import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Image,
} from "react-native";
import Svg, { Path } from "react-native-svg";

// ⬅️ Буцах айкон
const BackArrowIcon = ({ color = "#FFFFFF", size = 20 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 12H5M12 19l-7-7 7-7"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// Төлбөрийн хэрэгслүүдийн дата (qPay, Банкууд)
export interface PaymentOption {
  id: string;
  name: string;
  logo?: any; // require('./assets/qpay.png') эсвэл URL
}

const PAYMENT_METHODS: PaymentOption[] = [
  { id: "qpay", name: "qPay wallet" },
  { id: "khan", name: "Khan bank" },
  { id: "state", name: "State bank 3.0" },
  { id: "xac", name: "Xac bank" },
  { id: "tdb", name: "Trade and Development bank" },
  { id: "socialpay", name: "Social Pay" },
  { id: "most", name: "Most money" },
  { id: "nib", name: "National investment bank" },
  { id: "chinggis", name: "Chinggis khaan bank" },
  { id: "capitron", name: "Capitron bank" },
  { id: "bogd", name: "Bogd bank" },
  { id: "trans", name: "Trans bank" },
];

interface RenewMembershipScreenProps {
  onBackPress?: () => void;
  onSelectPayment?: (method: PaymentOption) => void;
}

export const RenewMembershipScreen: React.FC<RenewMembershipScreenProps> = ({
  onBackPress,
  onSelectPayment,
}) => {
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
            <Text style={styles.headerTitle}>Membership Form</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Main Title */}
          <Text style={styles.mainTitle}>RENEW{"\n"}MEMBERSHIP</Text>

          <View style={styles.divider} />

          {/* Description Text */}
          <Text style={styles.description}>
            Our 1 year membership is designed to enhance your experience at our
            bar and to provide you with exclusive benefits and privileges that
            are not available to the general public.
          </Text>

          {/* Payment Method Section */}
          <Text style={styles.sectionTitle}>Payment Method</Text>

          {/* Grid of Payment Cards */}
          <View style={styles.grid}>
            {PAYMENT_METHODS.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.card}
                activeOpacity={0.7}
                onPress={() => onSelectPayment && onSelectPayment(item)}
              >
                <View style={styles.logoContainer}>
                  {item.logo ? (
                    <Image source={item.logo} style={styles.logoImage} />
                  ) : (
                    <View style={styles.logoPlaceholder}>
                      <Text style={styles.logoPlaceholderText}>
                        {item.name.substring(0, 2).toUpperCase()}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={styles.cardText} numberOfLines={2}>
                  {item.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

// --- Styles ---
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
    paddingTop: 12,
    paddingBottom: 40,
  },
  mainTitle: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: 0.5,
    lineHeight: 34,
    marginBottom: 16,
  },
  divider: {
    height: 1,
    backgroundColor: "#27272A",
    marginBottom: 20,
  },
  description: {
    color: "#D4D4D8",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 28,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 16,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
  },
  card: {
    width: "48.5%", // 2 баганатай grid
    backgroundColor: "#18181B", // Зураг дээрх хар саарал карт
    borderRadius: 12,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 56,
  },
  logoContainer: {
    width: 36,
    height: 36,
    borderRadius: 8,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  logoImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  logoPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "#27272A",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  logoPlaceholderText: {
    color: "#3B82F6",
    fontSize: 12,
    fontWeight: "700",
  },
  cardText: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 16,
  },
});

export default RenewMembershipScreen;
