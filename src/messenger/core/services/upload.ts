// File-upload pipeline for the chat composer.
//
// Picks images via `react-native-image-picker` (or `expo-image-picker` when
// present); both are resolved lazily so the composer degrades gracefully (the
// attach button hides) when neither is installed. The uploaded file key is
// returned and sent as a message attachment via the `widgetsInsertMessage`
// mutation.
//
// Upload endpoint mirrors the erxes web uploader:
//   POST {gateway}/upload-file?kind=main&maxHeight=0&maxWidth=0
// and downloads via GET {gateway}/read-file?key=... (see getAttachmentUrl).

import { getFileUploadUrl } from "../utils/endpoints";
import type {
  PickedFile,
  UploadedAttachment,
  UploadOptions,
  UploadResponseType,
} from "../types/internal";
import { Platform } from "react-native";

const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png"];
const ALLOWED_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png"];

export const unsupportedImageUploadMessage =
  "Only PNG and JPG images can be uploaded.";

const EXTENSION_MIME_MAP: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  heic: "image/heic",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.ms-excel.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.ms-powerpoint.presentation",
  csv: "text/csv",
  txt: "text/plain",
  rtf: "application/rtf",
  json: "application/json",
  zip: "application/zip",
  rar: "application/vnd.rar",
  mp4: "video/mp4",
  mov: "video/quicktime",
  mp3: "audio/mpeg",
  wav: "audio/wav",
};

const getCleanPath = (value?: string | null): string => {
  const withoutQuery = (value || "").split("?")[0] || "";
  return withoutQuery.split("#")[0] || "";
};

const getExtension = (value?: string | null): string => {
  const match = getCleanPath(value).match(/\.([a-zA-Z0-9]+)$/);
  return match && match[1] ? match[1].toLowerCase() : "";
};

const normalizeMimeType = (type?: string | null): string => {
  if (!type) {
    return "";
  }
  return type === "image/jpg" ? "image/jpeg" : type.toLowerCase();
};

const getMimeTypeFromExtension = (extension: string): string => {
  if (extension === "jpg" || extension === "jpeg") {
    return "image/jpeg";
  }
  if (extension === "png") {
    return "image/png";
  }
  return "";
};

const getFileNameFromUri = (uri?: string | null): string => {
  const fileName = getCleanPath(uri).split("/").pop() || "";
  return getExtension(fileName) ? fileName : "";
};

const getImageFileName = (
  fileName?: string | null,
  uri?: string | null,
  type?: string | null,
): string => {
  if (fileName && getExtension(fileName)) {
    return fileName;
  }
  const uriFileName = getFileNameFromUri(uri);
  if (uriFileName) {
    return uriFileName;
  }
  const normalizedType = normalizeMimeType(type);
  let extension = "unsupported";
  if (normalizedType === "image/png") {
    extension = "png";
  }
  if (normalizedType === "image/jpeg") {
    extension = "jpg";
  }
  return `image-${Date.now()}.${extension}`;
};

const getImageMimeType = (
  type?: string | null,
  fileName?: string | null,
  uri?: string | null,
): string => {
  const normalizedType = normalizeMimeType(type);
  return (
    normalizedType ||
    getMimeTypeFromExtension(getExtension(fileName)) ||
    getMimeTypeFromExtension(getExtension(uri))
  );
};

export const isAllowedImageFile = (file: PickedFile): boolean => {
  const type = normalizeMimeType(file.type);
  if (type) {
    return ALLOWED_IMAGE_MIME_TYPES.includes(type);
  }
  const extension = getExtension(file.name) || getExtension(file.uri);
  return ALLOWED_IMAGE_EXTENSIONS.includes(extension);
};

const getGenericMimeType = (
  type?: string | null,
  fileName?: string | null,
  uri?: string | null,
): string => {
  const normalizedType = normalizeMimeType(type);
  return (
    normalizedType ||
    EXTENSION_MIME_MAP[getExtension(fileName)] ||
    EXTENSION_MIME_MAP[getExtension(uri)] ||
    "application/octet-stream"
  );
};

const getGenericFileName = (
  fileName?: string | null,
  uri?: string | null,
  type?: string | null,
): string => {
  if (fileName && getExtension(fileName)) {
    return fileName;
  }
  const uriFileName = getFileNameFromUri(uri);
  if (uriFileName) {
    return uriFileName;
  }
  if (fileName) {
    return fileName;
  }
  const normalizedType = normalizeMimeType(type);
  const matchedExtension = Object.keys(EXTENSION_MIME_MAP).find(
    (ext) => EXTENSION_MIME_MAP[ext] === normalizedType,
  );
  return `file-${Date.now()}.${matchedExtension || "bin"}`;
};

// Each `require` is a LITERAL string inside try/catch so Metro treats it as an
// OPTIONAL dependency — bundled when installed, skipped (without failing the
// build) when absent.
const getExpoPicker = (): unknown => {
  try {
    return require("expo-image-picker");
  } catch {
    return null;
  }
};

const getRNPicker = (): unknown => {
  try {
    return require("react-native-image-picker");
  } catch {
    return null;
  }
};

export const isImagePickerAvailable = (): boolean => {
  const expo = getExpoPicker() as { launchImageLibraryAsync?: unknown } | null;
  const rn = getRNPicker() as { launchImageLibrary?: unknown } | null;
  return Boolean(expo?.launchImageLibraryAsync || rn?.launchImageLibrary);
};

type ExpoAsset = {
  fileName?: string;
  uri: string;
  mimeType?: string;
  fileSize?: number;
};

type RNPickerAsset = {
  fileName?: string;
  uri: string;
  type?: string;
  fileSize?: number;
};

type PickerResult<T> = {
  canceled?: boolean;
  didCancel?: boolean;
  assets?: T[];
};

export const pickImages = async (): Promise<PickedFile[]> => {
  const expo = getExpoPicker() as {
    requestMediaLibraryPermissionsAsync?: () => Promise<{ granted: boolean }>;
    launchImageLibraryAsync?: (
      options: unknown,
    ) => Promise<PickerResult<ExpoAsset>>;
    UIImagePickerPreferredAssetRepresentationMode?: { Compatible: string };
  } | null;

  if (expo?.launchImageLibraryAsync) {
    if (expo.requestMediaLibraryPermissionsAsync) {
      const perm = await expo.requestMediaLibraryPermissionsAsync();
      if (perm && perm.granted === false) {
        return [];
      }
    }
    const result = await expo.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: 0,
      preferredAssetRepresentationMode:
        expo.UIImagePickerPreferredAssetRepresentationMode?.Compatible ||
        "compatible",
      quality: 0.8,
    });
    if (result?.canceled || !result?.assets) {
      return [];
    }
    return result.assets.map((asset) => {
      const name = getImageFileName(asset.fileName, asset.uri, asset.mimeType);
      return {
        uri: asset.uri,
        name,
        type: getImageMimeType(asset.mimeType, name, asset.uri),
        size: asset.fileSize,
      };
    });
  }

  const rn = getRNPicker() as {
    launchImageLibrary?: (
      options: unknown,
    ) => Promise<PickerResult<RNPickerAsset>>;
  } | null;

  if (rn?.launchImageLibrary) {
    const result = await rn.launchImageLibrary({
      mediaType: "photo",
      selectionLimit: 0,
      assetRepresentationMode: "compatible",
      quality: 0.8,
    });
    if (result?.didCancel || !result?.assets) {
      return [];
    }
    return result.assets.map((asset) => {
      const name = getImageFileName(asset.fileName, asset.uri, asset.type);
      return {
        uri: asset.uri,
        name,
        type: getImageMimeType(asset.type, name, asset.uri),
        size: asset.fileSize,
      };
    });
  }

  return [];
};

const getFileType = (file: PickedFile): string =>
  getGenericMimeType(file.type, file.name, file.uri);

const normalizeUploadResponse = (
  response: unknown,
  responseType: UploadResponseType,
): string => {
  if (responseType === "text") {
    return String(response).trim();
  }
  if (typeof response === "string") {
    return response.trim();
  }
  if (response && typeof response === "object") {
    const body = response as Record<string, unknown>;
    const candidate =
      body.url ?? body.key ?? body.name ?? body.response ?? body.file;
    return candidate ? String(candidate).trim() : "";
  }
  return "";
};

export const uploadFile = async (
  file: PickedFile,
  subDomain: string,
  options: UploadOptions = {},
): Promise<UploadedAttachment> => {
  const type = getFileType(file);
  const uploadFileInfo = {
    ...file,
    name: getGenericFileName(file.name, file.uri, type),
    type,
  };

  const form = new FormData();

  if (Platform.OS === "web") {
    const fileResponse = await fetch(uploadFileInfo.uri);
    const blob = await fileResponse.blob();
    form.append("file", blob, uploadFileInfo.name);
  } else {
    form.append("file", {
      uri: uploadFileInfo.uri,
      name: uploadFileInfo.name,
      type: uploadFileInfo.type,
    } as unknown as Blob);
  }

  if (options.extraFormData) {
    options.extraFormData.forEach(({ key, value }) => {
      form.append(key, value);
    });
  }

  const responseType = options.responseType || "text";
  const url =
    options.url ||
    getFileUploadUrl(
      subDomain,
      options.kind,
      options.maxHeight,
      options.maxWidth,
    );

  const response = await fetch(url, {
    method: "POST",
    body: form,
    credentials: "include",
    ...(options.userId ? { headers: { userId: options.userId } } : {}),
  });

  const responseBody = await (
    response[responseType] as () => Promise<unknown>
  )();

  if (!response.ok) {
    const detail =
      typeof responseBody === "string"
        ? responseBody.slice(0, 200)
        : JSON.stringify(responseBody).slice(0, 200);
    throw new Error(`Upload failed (${response.status}) ${detail}`.trim());
  }

  const key = normalizeUploadResponse(responseBody, responseType);

  if (!key) {
    throw new Error("Upload failed: empty file key");
  }

  return {
    url: key,
    name: uploadFileInfo.name,
    type: uploadFileInfo.type,
    size: uploadFileInfo.size,
  };
};
