import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Animated,
  PanResponder,
  Dimensions,
  BackHandler,
  Modal,
  Switch,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SearchNormal1, Setting4 } from "iconsax-react-native";
import dayjs from "dayjs";
import DateRangePicker from "../DateRangePickerComponent";
import ErrorMessage from "../../ErrorMessagr/Errormessagestyle";

const SCREEN_HEIGHT = Dimensions.get("window").height;

export const EMPTY_CONSOLIDATED_FILTERS = {
  search: "",
  startDate: null, // "YYYY-MM-DD" (DateRangePicker format)
  endDate: null,
  period: null,
  paymentStatus: [],
  floorIds: [],
  includeFullyPaid: false,
};

// Period items can come as strings or objects — read them defensively.
// Exported: InvoiceRegister's header "Select Month" uses them for the Consolidated tab.
export const periodValue = (p) => (typeof p === "object" ? p?.key ?? p?.type ?? p?.value ?? p?.label : p);
export const periodLabel = (p) => (typeof p === "object" ? p?.label ?? p?.name ?? String(periodValue(p)) : String(p));

// Fill From/To when a period chip is picked (same ranges as InvoiceRegister).
export const rangeForPeriod = (label = "") => {
  const l = String(label).toLowerCase().replace(/[_-]/g, " ");
  const F = "YYYY-MM-DD";
  if (l.includes("today")) {
    return { startDate: dayjs().format(F), endDate: dayjs().format(F) };
  }
  if (l.includes("this month")) {
    return { startDate: dayjs().startOf("month").format(F), endDate: dayjs().endOf("month").format(F) };
  }
  if (l.includes("last month")) {
    const m = dayjs().subtract(1, "month");
    return { startDate: m.startOf("month").format(F), endDate: m.endOf("month").format(F) };
  }
  const n = l.match(/last\s*(\d+)\s*month/);
  if (n) {
    return {
      startDate: dayjs().subtract(Number(n[1]) - 1, "month").startOf("month").format(F),
      endDate: dayjs().endOf("month").format(F),
    };
  }
  return { startDate: null, endDate: null };
};

const CheckChip = ({ label, checked, onPress }) => (
  <TouchableOpacity
    activeOpacity={0.8}
    onPress={onPress}
    style={[styles.chip, checked && styles.chipActive]}
  >
    <View style={[styles.checkbox, checked && styles.checkboxActive]}>
      {checked ? <Text style={styles.checkMark}>✓</Text> : null}
    </View>
    <Text style={[styles.chipText, checked && styles.chipTextActive]}>{label}</Text>
  </TouchableOpacity>
);

export default function ConsolidatedFilterSheet({
  visible,
  filterOptions = {},
  value = EMPTY_CONSOLIDATED_FILTERS, // currently applied filters
  onApply, // (nextFilters) => void
  onResetAll, // () => void
  onClose,
}) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  const [form, setForm] = useState(EMPTY_CONSOLIDATED_FILTERS);
  const [error, setError] = useState("");
  const [hidden, setHidden] = useState(false);
  const closingRef = useRef(false);
  const openStartedRef = useRef(false);

  // On (re)open: load the applied filters into the form during render, so no
  // re-render happens while the open animation is running.
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setHidden(false);
      setError("");
      setForm({
        ...EMPTY_CONSOLIDATED_FILTERS,
        ...value,
        paymentStatus: value?.paymentStatus || [],
        floorIds: value?.floorIds || [],
      });
    }
  }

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
    Animated.timing(translateY, { toValue: 0, duration: 250, useNativeDriver: true }).start();
  };

  const startOpen = () => {
    if (openStartedRef.current) return;
    openStartedRef.current = true;
    openSheet();
  };

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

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

  // Drag only from the handle/header so the ScrollView and inputs keep their touches.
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
    if (visible) {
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
    }
  }, [visible]);

  // ---------- form helpers ----------
  const update = (changes) => {
    setError("");
    setForm((prev) => ({ ...prev, ...changes }));
  };

  const toggleIn = (key, v) => {
    setError("");
    setForm((prev) => {
      const list = prev[key] || [];
      return {
        ...prev,
        [key]: list.includes(v) ? list.filter((x) => x !== v) : [...list, v],
      };
    });
  };

  const selectPeriod = (p) => {
    const v = periodValue(p);
    if (form.period === v) {
      update({ period: null, startDate: null, endDate: null });
      return;
    }
    update({ period: v, ...rangeForPeriod(periodLabel(p)) });
  };

  const handleApply = () => {
    if (form.startDate && !form.endDate) {
      setError("Please select an end date");
      return;
    }
    if (!form.startDate && form.endDate) {
      setError("Please select a start date");
      return;
    }
    onApply?.({ ...form, search: (form.search || "").trim() });
  };

  const handleResetAll = () => {
    setError("");
    setForm(EMPTY_CONSOLIDATED_FILTERS);
    onResetAll?.();
  };

  if (!visible) return null;

  const periods = filterOptions?.period || [];
  const statuses = filterOptions?.paymentStatus || [];
  const floors = filterOptions?.floors || [];
  const hasDate = !!(form.startDate || form.endDate || form.period);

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

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.kav}
        pointerEvents="box-none"
      >
        <Animated.View
          style={[
            styles.sheet,
            { transform: [{ translateY }], paddingBottom: 16 + insets.bottom },
          ]}
        >
          {/* Drag area */}
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View style={styles.dragIndicator} />
            <View style={styles.headerRow}>
              <Setting4 size={22} color="#18181B" variant="Linear" />
              <Text style={styles.headerTitle}>Filter by</Text>
            </View>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={{ paddingBottom: 8 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Search */}
            <Text style={styles.sectionLabel}>Search</Text>
            <View style={styles.searchBox}>
              <SearchNormal1 size={18} color="#9CA3AF" variant="Linear" />
              <TextInput
                value={form.search}
                onChangeText={(t) => update({ search: t })}
                placeholder="Search by tenant name"
                placeholderTextColor="#9CA3AF"
                style={styles.searchInput}
                returnKeyType="search"
              />
            </View>

            {/* Date Range */}
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionLabel}>Date Range</Text>
              <TouchableOpacity
                disabled={!hasDate}
                onPress={() => update({ startDate: null, endDate: null, period: null })}
              >
                <Text style={[styles.linkText, !hasDate && { color: "#A1A1AA" }]}>Reset</Text>
              </TouchableOpacity>
            </View>

            <DateRangePicker
              startDate={form.startDate}
              endDate={form.endDate}
              // A manual date overrides the period chip.
              onStartDateChange={(d) => update({ startDate: d, period: null })}
              onEndDateChange={(d) => update({ endDate: d, period: null })}
              startLabel="From"
              endLabel="To"
              startPlaceholder="From"
              endPlaceholder="To"
              displayFormat="DD-MM-YYYY"
            />

            {periods.length > 0 && (
              <View style={[styles.chipWrap, { marginTop: 12 }]}>
                {periods.map((p) => {
                  const v = periodValue(p);
                  const active = form.period === v;
                  return (
                    <TouchableOpacity
                      key={String(v)}
                      activeOpacity={0.8}
                      onPress={() => selectPeriod(p)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {periodLabel(p)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* Collection Status */}
            {statuses.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>Collection Status</Text>
                <View style={styles.chipWrap}>
                  {statuses.map((s) => (
                    <CheckChip
                      key={String(s?.key)}
                      label={s?.label}
                      checked={form.paymentStatus.includes(s?.key)}
                      onPress={() => toggleIn("paymentStatus", s?.key)}
                    />
                  ))}
                </View>
              </>
            )}

            {/* Floors */}
            {floors.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>Floors</Text>
                <View style={styles.chipWrap}>
                  {floors.map((f) => (
                    <CheckChip
                      key={String(f?.floorId)}
                      label={f?.floorName}
                      checked={form.floorIds.includes(f?.floorId)}
                      onPress={() => toggleIn("floorIds", f?.floorId)}
                    />
                  ))}
                </View>
              </>
            )}

            {/* Include fully paid */}
            <View style={styles.toggleCard}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.toggleTitle}>Include fully paid tenants & empty beds</Text>
                <Text style={styles.toggleSub}>Show stays with no outstanding balance</Text>
              </View>
              <Switch
                value={!!form.includeFullyPaid}
                onValueChange={(v) => update({ includeFullyPaid: v })}
                trackColor={{ false: "#E4E4E7", true: "#93B4F6" }}
                thumbColor={form.includeFullyPaid ? "#1D4ED8" : "#FFFFFF"}
              />
            </View>

            {error ? <ErrorMessage message={error} type="error" /> : null}
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.resetBtn} onPress={handleResetAll}>
              <Text style={styles.resetText}>Reset All</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.applyBtn} onPress={handleApply}>
              <Text style={styles.applyText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  kav: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    maxHeight: SCREEN_HEIGHT * 0.9,
  },
  dragArea: {
    paddingTop: 10,
    paddingBottom: 6,
  },
  dragIndicator: {
    width: 40,
    height: 5,
    backgroundColor: "#D4D4D8",
    borderRadius: 3,
    alignSelf: "center",
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerTitle: {
    marginLeft: 8,
    fontSize: 20,
    color: "#18181B",
    fontFamily: "Gilroy-Bold",
  },
  scroll: {
    flexGrow: 0,
  },
  sectionLabel: {
    fontSize: 14,
    color: "#27272A",
    fontFamily: "Gilroy-Semibold",
    marginTop: 14,
    marginBottom: 8,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  linkText: {
    marginTop: 14,
    marginBottom: 8,
    fontSize: 14,
    color: "#1D4ED8",
    fontFamily: "Gilroy-Semibold",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: "#18181B",
    fontFamily: "Gilroy-Medium",
    paddingVertical: 0,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: "#FFFFFF",
  },
  chipActive: {
    borderColor: "#1D4ED8",
    backgroundColor: "#EEF2FF",
  },
  chipText: {
    fontSize: 14,
    color: "#3F3F46",
    fontFamily: "Gilroy-Medium",
  },
  chipTextActive: {
    color: "#1D4ED8",
    fontFamily: "Gilroy-Semibold",
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: "#A1A1AA",
    marginRight: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxActive: {
    backgroundColor: "#1D4ED8",
    borderColor: "#1D4ED8",
  },
  checkMark: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    lineHeight: 13,
  },
  toggleCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
  },
  toggleTitle: {
    fontSize: 14,
    color: "#18181B",
    fontFamily: "Gilroy-Semibold",
  },
  toggleSub: {
    marginTop: 4,
    fontSize: 12,
    color: "#71717A",
    fontFamily: "Gilroy-Medium",
  },
  footer: {
    flexDirection: "row",
    paddingTop: 12,
  },
  resetBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#EEF2FF",
    marginRight: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  resetText: {
    color: "#1D4ED8",
    fontSize: 15,
    fontFamily: "Gilroy-Semibold",
  },
  applyBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#1D4ED8",
    alignItems: "center",
    justifyContent: "center",
  },
  applyText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Gilroy-Semibold",
  },
});
