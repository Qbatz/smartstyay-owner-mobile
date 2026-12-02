import React, { useContext, useEffect, useMemo, useState } from "react";
import {
    Image,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import ArrowLeft from "../../../Assets/Images/Arrow_left.png";
import DownArrow from "../../../Assets/Images/direction-down.png";
import FilterBottomSheet from "./FilterBottomSheet";
import { UseSetting } from "../../../Context/SettingContext";
import LockIcon from "../../../Assets/Images/lock.png"
import { CommonContexts } from "../../../Context/CommonContext";
import Loader from "../../Loader/Loader";

// Columns come from the API (consolidateInvoice.tableColumns / tableHeaders).
// Field names are read defensively: locked = always included, can't be unticked.
const toColumns = (tableColumns = [], tableHeaders = []) => {
    const source = tableColumns?.length ? tableColumns : tableHeaders;
    return (source || []).map((c, index) => {
        if (typeof c !== "object" || c === null) {
            return { key: String(c), label: String(c), locked: false, checked: true, order: index + 1 };
        }
        const label = c.label ?? c.header ?? c.title ?? c.name ?? tableHeaders?.[index] ?? `Column ${index + 1}`;
        return {
            // key = the API fieldName, sent back in tableColumns
            key: String(c.fieldName ?? c.key ?? c.field ?? c.columnKey ?? c.value ?? c.name ?? label),
            label,
            locked: !!(c.isLocked ?? c.locked ?? c.mandatory ?? c.isMandatory ?? c.fixed ?? c.isFixed ?? c.disabled),
            checked: c.isSelected ?? c.selected ?? c.checked ?? c.visible ?? true,
            order: c.order ?? index + 1,
        };
    });
};

const ExportConsolidatedView = () => {
    const navigation = useNavigation();
    const route = useRoute();

    const { consolidatedInvoiceList, consolidateInvoice, downloadConsolidatedInvoice } = UseSetting()
    const [previewError, setPreviewError] = useState("");
    const { activeHostelId } = useContext(CommonContexts);
    const [loading, setLoading] = useState(false);

    // Filter options / columns / defaults come from the consolidated API response.
    // This screen has its OWN selections — Invoice Register filters are not carried over.
    const filterOptions = consolidateInvoice?.filters || route?.params?.filterOptions || {};

    // ---------- Section 1: scope (own selection) ----------
    const [status, setStatus] = useState([]);
    const [floors, setFloors] = useState([]);
    const [tempStatus, setTempStatus] = useState([]);
    const [tempFloors, setTempFloors] = useState([]);
    const [statusSheet, setStatusSheet] = useState(false);
    const [floorSheet, setFloorSheet] = useState(false);
    const [includeFullyPaid, setIncludeFullyPaid] = useState(
        !!(consolidateInvoice?.includePaidInvoice || consolidateInvoice?.includeEmptyBeds)
    );

    // Data for this export's own selection — the API response is stored in the
    // consolidateInvoice context and the PDF preview reads it from there.
    const buildFilters = () => ({
        floorIds: floors,
        paymentStatus: status,
        includeFullyPaid: includeFullyPaid || undefined,
    });

    useEffect(() => {
        let active = true;
        setLoading(true);
        consolidatedInvoiceList(activeHostelId, buildFilters())
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeHostelId, status, floors, includeFullyPaid]);

    const tenantCount = (consolidateInvoice?.floors || []).reduce(
        (sum, f) => sum + (f?.rooms || []).reduce((s, r) => s + (r?.beds?.length || 0), 0),
        0
    );


    const statusOptions = (filterOptions?.paymentStatus || []).map(i => ({ label: i?.label, value: i?.key }));
    const floorOptions = (filterOptions?.floors || []).map(i => ({ label: i?.floorName, value: i?.floorId }));

    const selectionText = (selected, options, allText) => {
        if (!selected?.length) return allText;
        if (selected.length === 1) return options.find(o => o.value === selected[0])?.label || allText;
        return `${selected.length} selected`;
    };

    // ---------- Section 2: columns ----------
    const defaultColumns = useMemo(
        () => toColumns(consolidateInvoice?.tableColumns, consolidateInvoice?.tableHeaders),
        [consolidateInvoice?.tableColumns, consolidateInvoice?.tableHeaders]
    );
    const [columns, setColumns] = useState(defaultColumns);
    

    // API data can arrive after this screen mounts
    useEffect(() => {
        setColumns(defaultColumns);
    }, [defaultColumns]);

    const toggleColumn = (key) => {
        setColumns(prev => prev.map(c => (c.key === key && !c.locked ? { ...c, checked: !c.checked } : c)));
    };
    const selectAll = () => setColumns(prev => prev.map(c => ({ ...c, checked: true })));
    const resetColumns = () => setColumns(defaultColumns);
    const selectedCount = columns.filter(c => c.checked).length;

    // ---------- Section 3: PDF settings (defaults from API) ----------
    const groupByOptions = filterOptions?.groupBy || [];
    const groupByLabel = (() => {
        const g = groupByOptions[0];
        if (!g) return "Floor → Room → Bed";
        return typeof g === "object" ? (g?.label ?? g?.name ?? String(g?.key ?? "")) : String(g);
    })();
    const groupByValue = (() => {
        const g = groupByOptions[0];
        return typeof g === "object" ? (g?.key ?? g?.value ?? g?.type) : g;
    })();

    const [floorSubtotals, setFloorSubtotals] = useState(consolidateInvoice?.includeSubTotals ?? true);
    const [grandTotal, setGrandTotal] = useState(consolidateInvoice?.includeGrandTotal ?? true);
    const [showPropertyName, setShowPropertyName] = useState(consolidateInvoice?.includeHostelName ?? true);

    const handlePreview = async () => {
        if (!selectedCount) return;
        setPreviewError("");
        setLoading(true);
        try {
            // POST /v2/reports/download/invoice/consolidated/{hostelId} → PDF link
            const res = await downloadConsolidatedInvoice(activeHostelId, {
                paymentStatus: status,
                floorIds: floors,
                includePaidInvoice: includeFullyPaid,
                includeEmptyBeds: includeFullyPaid,
                groupBy: groupByValue,
                includeSubTotals: floorSubtotals,
                includeGrandTotal: grandTotal,
                includeHostelName: showPropertyName,
                isPaginated: false,
                // Every column with its tick state — the PDF shows only isSelected: true.
                // Locked columns are always included.
                tableColumns: columns.map(c => ({
                    fieldName: c.key,
                    isSelected: c.locked ? true : !!c.checked,
                    order: c.order,
                })),
            });

            if (res?.success && res?.url) {
                navigation.navigate("ConsolidatedPdfPreview", { url: res.url });
            } else {
                setPreviewError(typeof res?.message === "string" ? res.message : "Unable to generate PDF. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.main}>
            {loading && <Loader />}
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerRow}>
                    <TouchableOpacity onPress={() => navigation.goBack()}>
                        <Image source={ArrowLeft} style={styles.backIcon} />
                    </TouchableOpacity>
                    <Text style={styles.title}>Export Collection Sheet</Text>
                </View>
                <Text style={styles.subtitle}>
                    Floor-wise list of tenants with pending payments. Download and print it for your staff to collect.
                </Text>
            </View>

            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

                {/* 1. Report Scope */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <View style={styles.stepCircle}><Text style={styles.stepText}>1</Text></View>
                        <Text style={styles.cardTitle}>Report Scope</Text>
                    </View>
                    <Text style={styles.cardDesc}>Choose which invoices to include in this export.</Text>

                    <View style={styles.twoCol}>
                        <View style={{ flex: 1, marginRight: 8 }}>
                            <Text style={styles.fieldLabel}>COLLECTION STATUS</Text>
                            <TouchableOpacity
                                style={styles.dropdown}
                                onPress={() => { setTempStatus(status); setStatusSheet(true); }}
                            >
                                <Text style={styles.inputText} numberOfLines={1}>
                                    {selectionText(status, statusOptions, "All statuses")}
                                </Text>
                                <Image source={DownArrow} style={styles.downIcon} />
                            </TouchableOpacity>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.fieldLabel}>FLOOR</Text>
                            <TouchableOpacity
                                style={styles.dropdown}
                                onPress={() => { setTempFloors(floors); setFloorSheet(true); }}
                            >
                                <Text style={styles.inputText} numberOfLines={1}>
                                    {selectionText(floors, floorOptions, "All floors")}
                                </Text>
                                <Image source={DownArrow} style={styles.downIcon} />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View style={styles.infoBox}>
                        <Text style={styles.infoTitle}>
                            {includeFullyPaid ? "All tenants" : "Pending tenants only"}
                        </Text>
                        <Text style={styles.infoText}>
                            {includeFullyPaid
                                ? "Includes fully paid tenants and empty beds along with pending ones."
                                : "Includes unpaid, partially paid and overdue balances. Fully paid tenants are not included."}
                        </Text>
                        <Text style={styles.infoCount}>{tenantCount} tenant stays will be exported</Text>
                    </View>

                    <View style={styles.switchRow}>
                        <View style={{ flex: 1, paddingRight: 10 }}>
                            <Text style={styles.switchTitle}>Include fully paid tenants & empty beds</Text>
                            <Text style={styles.switchSub}>Add stays with no outstanding balance</Text>
                        </View>
                        <Switch
                            value={includeFullyPaid}
                            onValueChange={setIncludeFullyPaid}
                            trackColor={{ false: "#E4E4E7", true: "#1D4ED8" }}
                            thumbColor="#FFFFFF"
                        />
                    </View>
                </View>

                {/* 2. Choose What to Include */}
                <View style={styles.card}>
                    <View style={[styles.cardHeader, { justifyContent: "space-between" }]}>
                        <View style={{ flexDirection: "row", alignItems: "center" }}>
                            <View style={styles.stepCircle}><Text style={styles.stepText}>2</Text></View>
                            <Text style={styles.cardTitle}>Choose What to Include</Text>
                        </View>
                        <TouchableOpacity onPress={selectAll}>
                            <Text style={styles.linkText}>Select All</Text>
                        </TouchableOpacity>
                    </View>
                    <Text style={styles.cardDesc}>Pick the details to show in your collection sheet.</Text>

                    <View style={styles.columnGrid}>
                        {columns.map(c => (
                            <TouchableOpacity
                                key={c.key}
                                activeOpacity={c.locked ? 1 : 0.7}
                                onPress={() => toggleColumn(c.key)}
                                style={[styles.columnItem, c.locked && styles.columnLocked]}
                            >
                                <View style={[
                                    styles.checkbox,
                                    c.checked && styles.checkboxOn,
                                    c.locked && styles.checkboxLocked,
                                ]}>
                                    {c.checked && <Text style={styles.tick}>✓</Text>}
                                </View>
                                <Text style={[styles.columnText, c.locked && { color: "#A1A1AA" }]} numberOfLines={1}>
                                    {c.label}
                                </Text>
                                {c.locked &&  <Image source={LockIcon} style={{width:14,height:14}}/>}
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TouchableOpacity onPress={resetColumns} style={{ marginTop: 6 }}>
                        <Text style={styles.resetText}>↺  Reset to default</Text>
                    </TouchableOpacity>
                </View>

                {/* 3. PDF Settings */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <View style={styles.stepCircle}><Text style={styles.stepText}>3</Text></View>
                        <Text style={styles.cardTitle}>PDF Settings</Text>
                    </View>
                    <Text style={styles.cardDesc}>Choose how the collection sheet is grouped and totalled.</Text>

                    <Text style={styles.fieldLabel}>GROUP BY</Text>
                    <View style={styles.fixedBox}>
                        <Text style={styles.inputText}>{groupByLabel}</Text>
                        <Text style={styles.fixedTag}>FIXED</Text>
                    </View>

                    <Text style={styles.fieldLabel}>PAGE ORIENTATION</Text>
                    <View style={styles.fixedBox}>
                        <Text style={styles.inputText}>A4 · Landscape</Text>
                        <Text style={styles.fixedTag}>FIXED</Text>
                    </View>
                    <Text style={styles.noteText}>
                        Landscape keeps all money columns readable when printed. Headings repeat on every page.
                    </Text>

                    <View style={styles.divider} />

                    <View style={styles.settingRow}>
                        <Text style={styles.settingText}>Floor-wise subtotals</Text>
                        <Switch value={floorSubtotals} onValueChange={setFloorSubtotals}
                            trackColor={{ false: "#E4E4E7", true: "#1D4ED8" }} thumbColor="#FFFFFF" />
                    </View>
                    <View style={styles.settingRow}>
                        <Text style={styles.settingText}>Grand total</Text>
                        <Switch value={grandTotal} onValueChange={setGrandTotal}
                            trackColor={{ false: "#E4E4E7", true: "#1D4ED8" }} thumbColor="#FFFFFF" />
                    </View>
                    <View style={styles.settingRow}>
                        <Text style={styles.settingText}>Property name</Text>
                        <Switch value={showPropertyName} onValueChange={setShowPropertyName}
                            trackColor={{ false: "#E4E4E7", true: "#1D4ED8" }} thumbColor="#FFFFFF" />
                    </View>
                </View>
            </ScrollView>

            {/* Footer */}
            <View style={styles.footer}>
                <Text style={styles.footerSummary}>
                    {tenantCount} tenant stays · {selectedCount} columns · A4 landscape
                </Text>
                <Text style={styles.footerNote}>
                    Actual Rent is shown for reference and not added to Total Pending.
                </Text>
                {!!previewError && <Text style={styles.errorText}>{previewError}</Text>}
                <View style={styles.footerButtons}>
                    <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()}>
                        <Text style={styles.cancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.previewBtn, (!selectedCount || loading) && { opacity: 0.5 }]}
                        disabled={!selectedCount || loading}
                        onPress={handlePreview}
                    >
                        <Text style={styles.previewText}>Preview PDF</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <FilterBottomSheet
                visible={statusSheet}
                title="Collection Status"
                options={statusOptions}
                selectedValues={tempStatus}
                setSelectedValues={setTempStatus}
                onApply={() => { setStatus(tempStatus); setStatusSheet(false); }}
                onReset={() => { setTempStatus([]); setStatus([]); setStatusSheet(false); }}
                onClose={() => setStatusSheet(false)}
            />

            <FilterBottomSheet
                visible={floorSheet}
                title="Floor"
                options={floorOptions}
                selectedValues={tempFloors}
                setSelectedValues={setTempFloors}
                onApply={() => { setFloors(tempFloors); setFloorSheet(false); }}
                onReset={() => { setTempFloors([]); setFloors([]); setFloorSheet(false); }}
                onClose={() => setFloorSheet(false)}
            />
        </View>
    );
};
export default ExportConsolidatedView;

const styles = StyleSheet.create({
    main: {
        flex: 1,
        backgroundColor: "#F8FAFC",
    },
    header: {
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 16,
        paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 10 : 50,
        paddingBottom: 12,
    },
    headerRow: { flexDirection: "row", alignItems: "center" },
    backIcon: { width: 22, height: 22, marginRight: 10 },
    title: { fontSize: 20, fontFamily: "Gilroy-Bold", color: "#18181B" },
    subtitle: { marginTop: 6, fontSize: 13, color: "#71717A", fontFamily: "Gilroy-Medium" },

    scroll: { padding: 12, paddingBottom: 24 },

    card: {
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#EEF2F6",
        padding: 14,
        marginBottom: 12,
    },
    cardHeader: { flexDirection: "row", alignItems: "center" },
    stepCircle: {
        width: 22, height: 22, borderRadius: 11,
        backgroundColor: "#18181B",
        alignItems: "center", justifyContent: "center",
        marginRight: 8,
    },
    stepText: { color: "#FFFFFF", fontSize: 12, fontFamily: "Gilroy-Bold" },
    cardTitle: { fontSize: 17, fontFamily: "Gilroy-Bold", color: "#18181B" },
    cardDesc: { marginTop: 6, fontSize: 13, color: "#71717A", fontFamily: "Gilroy-Medium" },
    linkText: { color: "#1D4ED8", fontSize: 14, fontFamily: "Gilroy-Semibold" },

    fieldLabel: {
        marginTop: 14, marginBottom: 6,
        fontSize: 11, color: "#71717A", fontFamily: "Gilroy-Semibold",
        letterSpacing: 0.3,
    },
    inputText: { fontSize: 14, color: "#18181B", fontFamily: "Gilroy-Medium", flexShrink: 1 },
    twoCol: { flexDirection: "row" },
    dropdown: {
        height: 46, borderWidth: 1, borderColor: "#E5E7EB", borderRadius: 10,
        paddingHorizontal: 12,
        flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    },
    downIcon: { width: 14, height: 14, marginLeft: 6 },

    infoBox: {
        marginTop: 14, borderRadius: 10, padding: 12,
        backgroundColor: "#EEF2FF", borderWidth: 1, borderColor: "#DBE4FF",
    },
    infoTitle: { fontSize: 14, color: "#1D4ED8", fontFamily: "Gilroy-Semibold" },
    infoText: { marginTop: 4, fontSize: 12, color: "#3F3F46", fontFamily: "Gilroy-Medium" },
    infoCount: { marginTop: 6, fontSize: 12, color: "#18181B", fontFamily: "Gilroy-Bold" },

    switchRow: { flexDirection: "row", alignItems: "center", marginTop: 14 },
    switchTitle: { fontSize: 14, color: "#18181B", fontFamily: "Gilroy-Semibold" },
    switchSub: { marginTop: 2, fontSize: 12, color: "#A1A1AA", fontFamily: "Gilroy-Medium" },

    columnGrid: {
        flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between",
        marginTop: 12,
    },
    columnItem: {
        width: "48.5%",
        flexDirection: "row", alignItems: "center",
        borderWidth: 1, borderColor: "#E5E7EB", borderRadius: 10,
        paddingHorizontal: 10, height: 44, marginBottom: 8,
        backgroundColor: "#FFFFFF",
    },
    columnLocked: { backgroundColor: "#F4F4F5", borderColor: "#F4F4F5" },
    checkbox: {
        width: 18, height: 18, borderRadius: 4,
        borderWidth: 1.5, borderColor: "#A1A1AA",
        alignItems: "center", justifyContent: "center",
        marginRight: 8,
    },
    checkboxOn: { backgroundColor: "#1D4ED8", borderColor: "#1D4ED8" },
    checkboxLocked: { backgroundColor: "#A5B4FC", borderColor: "#A5B4FC" },
    tick: { color: "#FFFFFF", fontSize: 11, fontWeight: "700", lineHeight: 13 },
    columnText: { flex: 1, fontSize: 13, color: "#18181B", fontFamily: "Gilroy-Medium" },
    lock: { fontSize: 11, marginLeft: 4, opacity: 0.5 },
    resetText: { fontSize: 13, color: "#52525B", fontFamily: "Gilroy-Medium" },

    fixedBox: {
        height: 46, borderWidth: 1, borderColor: "#E5E7EB", borderRadius: 10,
        paddingHorizontal: 12,
        flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    },
    fixedTag: {
        fontSize: 10, color: "#71717A", fontFamily: "Gilroy-Semibold",
        backgroundColor: "#F4F4F5", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4,
    },
    noteText: { marginTop: 8, fontSize: 12, color: "#71717A", fontFamily: "Gilroy-Medium" },
    divider: { height: 1, backgroundColor: "#F1F1F1", marginVertical: 12 },
    settingRow: {
        flexDirection: "row", alignItems: "center", justifyContent: "space-between",
        paddingVertical: 6,
    },
    settingText: { fontSize: 14, color: "#18181B", fontFamily: "Gilroy-Semibold" },

    footer: {
        backgroundColor: "#FFFFFF",
        borderTopWidth: 1, borderTopColor: "#EEF2F6",
        paddingHorizontal: 16, paddingTop: 10,
        paddingBottom: Platform.OS === "android" ? 45 : 30,
    },
    footerSummary: { fontSize: 13, color: "#18181B", fontFamily: "Gilroy-Semibold" },
    footerNote: { marginTop: 2, fontSize: 11, color: "#71717A", fontFamily: "Gilroy-Medium" },
    errorText: { marginTop: 6, fontSize: 12, color: "#E02D2D", fontFamily: "Gilroy-Medium" },
    footerButtons: { flexDirection: "row", marginTop: 10 },
    cancelBtn: {
        flex: 1, height: 48, borderRadius: 12,
        borderWidth: 1, borderColor: "#E5E7EB",
        alignItems: "center", justifyContent: "center", marginRight: 10,
    },
    cancelText: { fontSize: 15, color: "#18181B", fontFamily: "Gilroy-Semibold" },
    previewBtn: {
        flex: 1.6, height: 48, borderRadius: 12,
        backgroundColor: "#1D4ED8",
        alignItems: "center", justifyContent: "center",
    },
    previewText: { fontSize: 15, color: "#FFFFFF", fontFamily: "Gilroy-Semibold" },
});
