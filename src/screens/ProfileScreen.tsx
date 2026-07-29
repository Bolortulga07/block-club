import { BackArrowIcon, EditIcon } from "@/messenger/core/components/Icons";
import {
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  View,
  Text,
  StatusBar,
  StyleSheet,
} from "react-native";
import { useAuth } from "@/auth/authContext";

interface ProfileScreenProps {
  onBackPress?: () => void;
  onEditNamePress?: () => void;
  onRenewPress?: () => void;
}

const formatValidDate = (isoDate?: string): string => {
  if (!isoDate) return "—";
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate; // already formatted, or unparsable
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  onBackPress,
  onEditNamePress,
  onRenewPress,
}) => {
  const { user, membership, isMembershipLoading } = useAuth();

  const firstName = user?.firstName?.trim() || "Хэрэглэгч";
  const fullName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() ||
    user?.email ||
    "Нэр оруулаагүй";

  const membershipStatus = isMembershipLoading
    ? "Ачааллаж байна..."
    : (membership?.statusLabel ??
      (membership?.status
        ? `${membership.status} Membership`
        : "Membership байхгүй"));
  const validDate = isMembershipLoading
    ? "—"
    : formatValidDate(membership?.validUntil);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />
      <View style={styles.container}>
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={onBackPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <BackArrowIcon color="#FFFFFF" size={20} />
            <Text style={styles.headerTitle}>My Profile</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Greeting Section */}
          <View style={styles.greetingSection}>
            <Text style={styles.greetingTitle}>Hi {firstName},</Text>
            <Text style={styles.greetingSubtitle}>
              Let's make today awesome! ❤️
            </Text>
          </View>

          {/* Details Section */}
          <View style={styles.detailsContainer}>
            {/* Full Name Field */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>FULL NAME</Text>
              <View style={styles.fieldRow}>
                <Text style={styles.fieldValue}>{fullName}</Text>
                <TouchableOpacity
                  onPress={onEditNamePress}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <EditIcon color="#52525B" size={18} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Active Membership Type */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Active membership type</Text>
              <View style={styles.statusRow}>
                <View style={styles.greenDot} />
                <Text style={styles.statusText}>{membershipStatus}</Text>
              </View>
            </View>

            {/* Valid Until */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Valid until</Text>
              <View style={styles.statusRow}>
                <View style={styles.greenDot} />
                <Text style={styles.statusText}>{validDate}</Text>
              </View>
            </View>
          </View>

          {/* Renew Button */}
          <TouchableOpacity
            style={styles.renewButton}
            activeOpacity={0.8}
            onPress={onRenewPress}
          >
            <Text style={styles.renewButtonText}>RENEW MEMBERSHIP</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#000000",
  },
  container: {
    flex: 1,
    backgroundColor: "#000000",
    paddingHorizontal: 20,
  },
  header: {
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },
  scrollContent: {
    paddingTop: 16,
    paddingBottom: 40,
  },
  greetingSection: {
    marginBottom: 32,
  },
  greetingTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 4,
  },
  greetingSubtitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "600",
  },
  detailsContainer: {
    gap: 28,
    marginBottom: 40,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    color: "#71717A", // Бүдэг саарал шошго
    fontSize: 13,
    fontWeight: "500",
    textTransform: "uppercase",
  },
  fieldRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  fieldValue: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "500",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  greenDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#22C55E",
  },
  statusText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "500",
  },
  renewButton: {
    backgroundColor: "#27272A",
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
  },
  renewButtonText: {
    color: "#A1A1AA",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
});

export default ProfileScreen;
