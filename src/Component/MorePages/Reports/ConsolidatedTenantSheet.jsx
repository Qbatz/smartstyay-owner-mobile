import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Animated,
  PanResponder,
  Dimensions,
  BackHandler,
  Modal,
  Image,
  LayoutAnimation,
  Platform,
  UIManager,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowDown2 } from "iconsax-react-native";
import dayjs from "dayjs";
import DoorIcon from "../../../Assets/Images/doorIcon.png";
import BedIcon from "../../../Assets/Images/bedReportsIcon.png";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const SCREEN_HEIGHT = Dimensions.get("window").height;

// API field names vary — return the first defined value.
const pick = (obj, ...keys) => {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return undefined;
};

const money = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return "₹0";
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
};

const fmtDate = (d) => {
  if (!d) return "-";
  const parsed = dayjs(d);
  return parsed.isValid() ? parsed.format("DD MMM YYYY") : String(d);
};

const initials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("") || "-";

const statusColors = (status = "") => {
  const s = String(status).toLowerCase();
  if (s.includes("partial")) return { color: "#D98500", backgroundColor: "#FFF4E0" };
  if (s.includes("paid")) return { color: "#16A34A", backgroundColor: "#EAF8EF" };
  return { color: "#E02D2D", backgroundColor: "#FFF5F5" };
};

const StatusChip = ({ status, style }) =>
  status ? (
    <Text style={[styles.statusChip, statusColors(status), style]}>{status}</Text>
  ) : null;

const isInvoiceOverdue = (inv) => {
  const flag = pick(inv, "isOverdue", "overdue");
  if (typeof flag === "boolean") return flag;
  const due = pick(inv, "dueDate", "due_date");
  const status = String(pick(inv, "status", "paymentStatus") || "").toLowerCase();
  if (!due || status === "paid") return false;
  const d = dayjs(due);
  return d.isValid() && d.isBefore(dayjs(), "day");
};

const InvoiceCard = ({ inv }) => {
  const number = pick(inv, "invoiceNumber", "invoiceNo", "invoice_number", "invoiceId");
  const status = pick(inv, "status", "paymentStatus");
  const pending = pick(inv, "pendingAmount", "balanceAmount", "dueAmount", "amount");
  const type = pick(inv, "invoiceType", "type", "category", "description") || "Invoice";
  const invoiceDate = pick(inv, "invoiceDate", "date", "createdAt");
  const dueDate = pick(inv, "dueDate", "due_date");
  const total = pick(inv, "totalAmount", "invoiceAmount", "amount");
  const paid = pick(inv, "paidAmount", "collectedAmount", "receivedAmount") ?? 0;
  const overdue = isInvoiceOverdue(inv);

  return (
    <View style={styles.invCard}>
      <View style={styles.invHeader}>
        <View style={styles.invHeaderLeft}>
          <Text style={styles.invNumber} numberOfLines={1}>
            {number || "Invoice"}
          </Text>
          <StatusChip status={status} />
        </View>
        <Text style={styles.invAmount}>{money(pending)}</Text>
      </View>

      <View style={styles.invDivider} />

      <View style={styles.invRow}>
        <Text style={styles.invLabel}>{type}</Text>
        <Text style={styles.invValue}>{fmtDate(invoiceDate)}</Text>
      </View>
      <View style={styles.invRow}>
        <Text style={styles.invLabel}>Due</Text>
        <Text style={[styles.invValue, overdue && styles.overdueTxt]}>
          {fmtDate(dueDate)}
          {overdue ? " · Overdue" : ""}
        </Text>
      </View>
      <View style={styles.invRow}>
        <Text style={styles.invLabel}>Collected</Text>
        <Text style={styles.invValue}>
          {money(paid)} of {money(total)}
        </Text>
      </View>
    </View>
  );
};

/**
 * Bottom sheet with a tenant's pending breakdown and pending invoices.
 * `tenant` = { bed, roomName, floorName } — null hides the sheet.
 */
export default function ConsolidatedTenantSheet({ tenant, onClose }) {
  const visible = !!tenant;
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const closingRef = useRef(false);
  const openStartedRef = useRef(false);
  const [hidden, setHidden] = useState(false);
  const [invoicesOpen, setInvoicesOpen] = useState(true);

  // Keep the last tenant while the close animation runs.
  const [shown, setShown] = useState(tenant);
  const [prevTenant, setPrevTenant] = useState(tenant);
  if (tenant !== prevTenant) {
    setPrevTenant(tenant);
    if (tenant) {
      setShown(tenant);
      setHidden(false);
      setInvoicesOpen(true);
    }
  }

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const overlayOpacity = useMemo(
    () =>
      translateY.interpolate({
        inputRange: [0, SCREEN_HEIGHT * 0.4],
        outputRange: [1, 0],
        extrapolate: "clamp",
      }),
    [translateY]
  );

  const openSheet = () => {
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 2,
      speed: 14,
    }).start();
  };

  const startOpen = () => {
    if (openStartedRef.current) return;
    openStartedRef.current = true;
    openSheet();
  };

  const closeSheet = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    translateY.stopAnimation();
    Animated.timing(translateY, {
      toValue: SCREEN_HEIGHT,
      duration: 220,
      useNativeDriver: true,
    }).start(() => {
      setHidden(true);
      onCloseRef.current?.();
    });
  };

  // Drag only from the handle/header so the ScrollView keeps its own touches.
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 5,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          translateY.stopAnimation();
          translateY.setValue(0);
        },
        onPanResponderMove: (_, g) => {
          if (closingRef.current) return;
          translateY.setValue(Math.max(0, g.dy));
        },
        onPanResponderRelease: (_, g) => {
          if (g.dy > 120 || g.vy > 1.2) closeSheet();
          else openSheet();
        },
        onPanResponderTerminate: () => openSheet(),
      }),
    [translateY]
  );

  useEffect(() => {
    if (!visible) return;
    closingRef.current = false;
    openStartedRef.current = false;
    translateY.stopAnimation();
    translateY.setValue(SCREEN_HEIGHT);

    const fallback = setTimeout(startOpen, 150); // in case Modal onShow doesn't fire
    const backHandler = BackHandler.addEventListener("hardwareBackPress", () => {
      closeSheet();
      return true;
    });
    return () => {
      clearTimeout(fallback);
      backHandler.remove();
    };
  }, [visible]);

  if (!visible || !shown) return null;

  const { bed = {}, roomName, floorName } = shown;
  const name = pick(bed, "tenantName", "name") || "-";
  const phone = pick(bed, "mobileNumber", "mobileNo", "phone", "phoneNumber", "tenantPhone", "mobile");
  const status = pick(bed, "status", "paymentStatus");
  const totalPending = pick(bed, "totalPendingAmount", "pendingAmount") ?? 0;
  const actualRent = pick(bed, "actualRent", "rentAmount", "rent");
  const invoices = pick(bed, "invoices", "pendingInvoices", "invoiceList") || [];

  const breakdown = [
    { label: "Pending Rent", value: pick(bed, "pendingRent", "rentPending") },
    { label: "Pending EB", value: pick(bed, "pendingEb", "pendingEB", "ebPending", "pendingElectricity") },
    { label: "Pending Advance", value: pick(bed, "pendingAdvance", "advancePending") },
    { label: "Pending Non-refundable", value: pick(bed, "pendingNonRefundable", "nonRefundablePending") },
  ];

  const toggleInvoices = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setInvoicesOpen((o) => !o);
  };

  return (
    <Modal
      visible={!hidden}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={closeSheet}
      onShow={startOpen}
    >
      <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={closeSheet} />
      </Animated.View>

      <View style={styles.wrapper} pointerEvents="box-none">
        <Animated.View
          style={[styles.sheet, { transform: [{ translateY }], paddingBottom: 12 + insets.bottom }]}
        >
          {/* Drag area + title */}
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View style={styles.dragIndicator} />
            <View style={styles.titleRow}>
              <Text style={styles.title}>Pending Details</Text>
              <StatusChip status={status} style={styles.titleChip} />
            </View>
          </View>
          <View style={styles.divider} />

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {/* Tenant */}
            <View style={styles.tenantRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarTxt}>{initials(name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.tenantName} numberOfLines={1}>
                  {name}
                </Text>
                <View style={styles.metaRow}>
                  {!!floorName && <Text style={styles.floorChip}>{floorName}</Text>}
                  {!!roomName && (
                    <View style={styles.metaSeg}>
                      <Image source={DoorIcon} style={styles.metaIcon} />
                      <Text style={styles.metaTxt}>{roomName}</Text>
                    </View>
                  )}
                  {!!bed?.bedName && (
                    <View style={styles.metaSeg}>
                      <Image source={BedIcon} style={styles.metaIcon} />
                      <Text style={styles.metaTxt}>{bed.bedName}</Text>
                    </View>
                  )}
                </View>
                {!!phone && <Text style={styles.phone}>{phone}</Text>}
              </View>
            </View>

            {/* Totals */}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Pending</Text>
              <Text style={styles.totalValue}>{money(totalPending)}</Text>
            </View>

            <View style={styles.breakdown}>
              {breakdown.map((b) => (
                <View key={b.label} style={styles.breakRow}>
                  <Text style={styles.breakLabel}>{b.label}</Text>
                  <Text style={styles.breakValue}>{money(b.value ?? 0)}</Text>
                </View>
              ))}
              {actualRent !== undefined && (
                <View style={styles.breakRow}>
                  <Text style={[styles.breakLabel, styles.refTxt]}>Actual Rent (reference)</Text>
                  <Text style={[styles.breakValue, styles.refTxt]}>{money(actualRent)}</Text>
                </View>
              )}
            </View>

            {/* Pending invoices */}
            <TouchableOpacity style={styles.sectionHeader} activeOpacity={0.7} onPress={toggleInvoices}>
              <Text style={styles.sectionTitle}>
                Pending Invoices ({invoices.length || bed?.invoiceCount || 0})
              </Text>
              <ArrowDown2
                size={18}
                color="#18181B"
                style={{ transform: [{ rotate: invoicesOpen ? "180deg" : "0deg" }] }}
              />
            </TouchableOpacity>

            {invoicesOpen &&
              (invoices.length > 0 ? (
                invoices.map((inv, idx) => (
                  <InvoiceCard key={String(pick(inv, "invoiceId", "id", "invoiceNumber") ?? idx)} inv={inv} />
                ))
              ) : (
                <Text style={styles.emptyTxt}>No invoice details available.</Text>
              ))}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  wrapper: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: SCREEN_HEIGHT * 0.88,
  },
  dragArea: {
    paddingTop: 10,
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  dragIndicator: {
    width: 44,
    height: 5,
    backgroundColor: "#D4D4D8",
    borderRadius: 3,
    alignSelf: "center",
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 18,
    color: "#27272A",
    fontFamily: "Gilroy-Semibold",
  },
  titleChip: {
    fontSize: 13,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 14,
    overflow: "hidden",
  },
  divider: {
    height: 1,
    backgroundColor: "#EFEFEF",
    marginHorizontal: 20,
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },

  // Tenant
  tenantRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#E8EDF7",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  avatarTxt: {
    fontSize: 18,
    color: "#4B5563",
    fontFamily: "Gilroy-Semibold",
  },
  tenantName: {
    fontSize: 20,
    color: "#222222",
    fontFamily: "Gilroy-Semibold",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    marginTop: 6,
    gap: 10,
  },
  floorChip: {
    fontSize: 12,
    color: "#8A5A00",
    backgroundColor: "#FDECC8",
    fontFamily: "Gilroy-Medium",
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
    overflow: "hidden",
  },
  metaSeg: {
    flexDirection: "row",
    alignItems: "center",
  },
  metaIcon: {
    width: 16,
    height: 16,
    marginRight: 4,
  },
  metaTxt: {
    fontSize: 13,
    color: "#222222",
    fontFamily: "Gilroy-Medium",
  },
  phone: {
    marginTop: 6,
    fontSize: 13,
    color: "#6B7280",
    fontFamily: "Gilroy-Medium",
  },

  // Totals
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 22,
  },
  totalLabel: {
    fontSize: 18,
    color: "#111827",
    fontFamily: "Gilroy-Semibold",
  },
  totalValue: {
    fontSize: 22,
    color: "#111827",
    fontFamily: "Gilroy-Bold",
  },
  breakdown: {
    marginTop: 10,
    paddingHorizontal: 4,
  },
  breakRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  breakLabel: {
    fontSize: 14,
    color: "#4B4B4B",
    fontFamily: "Gilroy-Medium",
  },
  breakValue: {
    fontSize: 15,
    color: "#222222",
    fontFamily: "Gilroy-Semibold",
  },
  refTxt: {
    color: "#A1A1AA",
    fontFamily: "Gilroy-Regular",
  },

  // Invoices
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    marginBottom: 10,
    paddingVertical: 4,
  },
  sectionTitle: {
    fontSize: 17,
    color: "#222222",
    fontFamily: "Gilroy-Semibold",
  },
  invCard: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    backgroundColor: "#fff",
  },
  invHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  invHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 8,
  },
  invNumber: {
    fontSize: 15,
    color: "#222222",
    fontFamily: "Gilroy-Semibold",
    flexShrink: 1,
  },
  invAmount: {
    fontSize: 17,
    color: "#222222",
    fontFamily: "Gilroy-Bold",
  },
  invDivider: {
    height: 1,
    backgroundColor: "#EFEFEF",
    marginVertical: 10,
  },
  invRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  invLabel: {
    fontSize: 13,
    color: "#6B7280",
    fontFamily: "Gilroy-Medium",
  },
  invValue: {
    fontSize: 13,
    color: "#222222",
    fontFamily: "Gilroy-Medium",
  },
  overdueTxt: {
    color: "#E02D2D",
  },
  emptyTxt: {
    fontSize: 13,
    color: "#8A8A8A",
    fontFamily: "Gilroy-Medium",
    textAlign: "center",
    paddingVertical: 12,
  },
  statusChip: {
    fontSize: 11,
    fontFamily: "Gilroy-Medium",
    marginLeft: 8,
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 8,
    overflow: "hidden",
  },
});
