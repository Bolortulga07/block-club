// Small string utilities used by the chat UI.

/**
 * Strip HTML tags and named entities. Optionally trims the result to a max
 * length (defaults to 70 characters) for list previews.
 */
export const stripHtml = (
  value: unknown,
  options: { withoutCut?: boolean; maxLength?: number } = {}
): string => {
  if (typeof value !== 'string' || value.length === 0) {
    return '';
  }
  const withoutTags = value.replace(/(&nbsp;|<([^>]+)>)/gi, '');
  const withoutNumericEntities = withoutTags.replace(
    /&#[0-9][0-9][0-9][0-9];/gi,
    ' '
  );
  if (options.withoutCut) {
    return withoutNumericEntities;
  }
  const max = options.maxLength ?? 70;
  return withoutNumericEntities.slice(0, max);
};
