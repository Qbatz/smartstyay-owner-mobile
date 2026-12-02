import React, { useContext, useEffect, useRef, useState } from "react";
import { Animated, Dimensions, FlatList, Image, PanResponder, ScrollView, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View } from "react-native";
import { useHasPermission } from "../../../Utils/useHasPermission";
import { UseSetting } from "../../../Context/SettingContext";
import { CommonContexts } from "../../../Context/CommonContext";
import LinearGradient from "react-native-linear-gradient";
import DoorIcon from "../../../Assets/Images/doorIcon.png"
import BedIcon from "../../../Assets/Images/bedReportsIcon.png"
import FilterBottomSheet from "./FilterBottomSheet";
import DownArrow from "../../../Assets/Images/direction-down.png";
import Loader from "../../Loader/Loader";
import FilterIcon from "../../../Assets/Images/filter.png";
import EmptyState from "../../../Assets/Images/Empty_state.png";
import dayjs from "dayjs";
import ConsolidatedFilterSheet, { EMPTY_CONSOLIDATED_FILTERS, periodValue, periodLabel, rangeForPeriod } from "./ConsolidatedFilterSheet";
import ConsolidatedTenantSheet from "./ConsolidatedTenantSheet";
import { PGContext } from "../../../Context/PGContext";
import { useNavigation } from "@react-navigation/native";




const { width } = Dimensions.get("window");
// const CARD_WIDTH = width * 0.44
// headerPeriod: period picked from InvoiceRegister's header "Select Month".
// onPeriodChange: tells the header when the period changes here (Filter by sheet / reset).
const ConsolidatedViewInvoice = ({ headerPeriod = null, onPeriodChange }) => {


    const { getParticularHostelDetails, PGDetails } = useContext(PGContext);
    const { activeHostelId, } = useContext(CommonContexts);
    const { consolidatedInvoiceList, consolidateInvoice } = UseSetting()

    // Label + From/To for a period value, same as picking the chip in the Filter by sheet
    const periodWithRange = (value) => {
        if (!value) return { period: null, startDate: null, endDate: null }
        const item = (consolidateInvoice?.filters?.period || []).find(p => periodValue(p) === value)
        return { period: value, ...rangeForPeriod(item ? periodLabel(item) : value) }
    }
    const [statusSheetOpen, setStatusSheetOpen] = useState(false)
    const [tempStatus, setTempStatus] = useState([])
    const [tempFloor, setTempFloor] = useState([])
    // What is actually applied (temp* is only the sheet's working selection)
    const [appliedStatus, setAppliedStatus] = useState([])
    const [appliedFloor, setAppliedFloor] = useState([])
    const [showFloorFilter, setShowFloorFilter] = useState(false)
    const [loading, setLoading] = useState(false)
    const [showCommonFilter, setShowCommonFilter] = useState(false)
    // { bed, roomName, floorName } of the tapped tenant — opens the details sheet.
    const [selectedTenant, setSelectedTenant] = useState(null)
    const [appliedCommon, setAppliedCommon] = useState(() => ({
        search: "", includeFullyPaid: false,
        // Tab re-mounts this view — start with the header's period if one is selected
        ...periodWithRange(headerPeriod),
    }))



    console.log("ConsolidatedInv", consolidateInvoice)

    const {
        canWriteModule: canWriteReports,
        canReadModule: canReadReports,
        canUpdateModule: canUpdateReports,
        canDeleteModule: canDeleteReports,
    } = useHasPermission("Reports")

    const isValidSubscription = PGDetails?.isSubscriptionActive;
    const isExportAllow = isValidSubscription && canReadReports;

    const fetchConsolidatedReports = async () => {
        setLoading(true)
        try {
            const res = await consolidatedInvoiceList(activeHostelId)
            console.log("newlistof", res)
        } catch (error) {
            setLoading(false)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        // Header month already selected (e.g. switched back to this tab) -> load with it
        if (headerPeriod) {
            applyTopFilter()
        } else {
            fetchConsolidatedReports()
        }
    }, [])

    // Header "Select Month" changed -> apply it like the Filter by sheet's period chip
    useEffect(() => {
        if ((headerPeriod || null) === (appliedCommon.period || null)) return
        const next = periodWithRange(headerPeriod)
        setAppliedCommon(prev => ({ ...prev, ...next }))
        applyTopFilter(next)
    }, [headerPeriod])

    // useEffect(()=>{
    //     if(showFloorFilter){
    //         setShowFloorFilter(!showFloorFilter)
    //     }
    // },[showFloorFilter])


    const AnimatedNumber = ({ value, duration = 800 }) => {
        console.log("karana", value)
        const targetValue = Number(value) || 0;

        const animatedValue = useRef(new Animated.Value(0)).current;
        const [displayValue, setDisplayValue] = useState(0);

        useEffect(() => {
            animatedValue.stopAnimation();
            animatedValue.setValue(0);
            setDisplayValue(0);

            const listenerId = animatedValue.addListener(({ value }) => {
                setDisplayValue(Math.floor(value));
            });

            const animation = Animated.timing(animatedValue, {
                toValue: targetValue,
                duration,
                useNativeDriver: false,
            });

            animation.start(({ finished }) => {
                if (finished) {
                    setDisplayValue(targetValue);
                }
            });

            return () => {
                animation.stop();
                animatedValue.removeListener(listenerId);
            };
        }, [targetValue, duration, animatedValue]);

        return <Text>{displayValue}</Text>;
    };


    const statusOptions = consolidateInvoice?.filters?.paymentStatus?.map(i => ({
        label: i?.label,
        value: i?.key,
    }))

    const floorOptions = consolidateInvoice?.filters?.floors.map(i => ({
        label: i?.floorName,
        value: i?.floorId,
    }))

    console.log(tempFloor)

    // Labels of the applied Status / Floor values — shown as chips under the filter row
    const appliedStatusLabels = (appliedStatus || []).map(v =>
        statusOptions?.find(o => o.value === v)?.label ?? v
    )
    const appliedFloorLabels = (appliedFloor || []).map(v =>
        floorOptions?.find(o => o.value === v)?.label ?? v
    )
    const hasTopFilters = appliedStatus.length > 0 || appliedFloor.length > 0

    const applyTopFilter = async (overrides = {}) => {
        console.log("jillana")
        setLoading(true)
        try {
            const common = { ...appliedCommon, ...overrides }

            const filters = {
                floorIds: overrides.floorIds ?? appliedFloor ?? [],
                paymentStatus: overrides.paymentStatus ?? appliedStatus ?? [],
                search: common.search?.trim() || undefined,
                startDate: common.startDate ? dayjs(common.startDate).format("DD-MM-YYYY") : undefined,
                endDate: common.endDate ? dayjs(common.endDate).format("DD-MM-YYYY") : undefined,
                period: common.period || undefined,
                includeFullyPaid: common.includeFullyPaid || undefined,
            }

            const res = await consolidatedInvoiceList(activeHostelId, filters)
            console.log("parapu", res)
        } catch (error) {
            setLoading(false)
        } finally {
            setLoading(false)
        }
    }

    // Only floors that actually have beds to show (filters can leave floors/rooms empty).
    const navigation = useNavigation()

    // Export page makes its own selection — list filters are not passed.
    const openExportPage = () => {
        navigation.navigate("ExportConsolidatedView", {
            filterOptions: consolidateInvoice?.filters,
        })
    }

    const visibleFloors = (consolidateInvoice?.floors || []).filter(f =>
        (f?.rooms || []).some(r => (r?.beds || []).length > 0)
    )
    const listData = [{ __type: "summary" }, { __type: "filters" }, ...visibleFloors]

    const hasActiveFilters =
        (appliedStatus?.length || 0) > 0 ||
        (appliedFloor?.length || 0) > 0 ||
        !!appliedCommon.search ||
        !!appliedCommon.startDate ||
        !!appliedCommon.endDate ||
        !!appliedCommon.period ||
        !!appliedCommon.includeFullyPaid

    const resetAllFilters = async () => {
        const { paymentStatus, floorIds, ...common } = EMPTY_CONSOLIDATED_FILTERS
        setTempStatus([])
        setTempFloor([])
        setAppliedStatus([])
        setAppliedFloor([])
        setAppliedCommon(common)
        setShowCommonFilter(false)
        onPeriodChange?.(null)
        await fetchConsolidatedReports()
    }

    // Reset button under the chips — clears Status + Floor, keeps other filters
    const resetTopFilters = async () => {
        setTempStatus([])
        setTempFloor([])
        setAppliedStatus([])
        setAppliedFloor([])
        await applyTopFilter({ paymentStatus: [], floorIds: [] })
    }

    return (
        <>

            {loading && <Loader />}

            <View style={styles.container}>
                {/* One list: [summary card, filter row (sticky), ...floors].
                    The card scrolls away, the filter row stays pinned at the top. */}
                <FlatList
                    data={listData}
                    keyExtractor={(item, index) => String(item?.__type ?? item?.floorId ?? index)}
                    stickyHeaderIndices={[1]}
                    contentContainerStyle={{ flexGrow: 1, paddingBottom: 80 }}
                    showsVerticalScrollIndicator={false}
                    ListFooterComponent={
                        !loading && visibleFloors.length === 0 ? (
                            <View style={styles.emptyContainer}>
                                <Image source={EmptyState} style={styles.emptyIcon} resizeMode="contain" />
                                <Text style={styles.emptyTitle}>No Reports available</Text>
                                <Text style={styles.emptySubTitle}>
                                    {hasActiveFilters
                                        ? "No tenants match the selected filters."
                                        : "There are no invoices to show yet."}
                                </Text>
                                {hasActiveFilters && (
                                    <TouchableOpacity style={styles.emptyResetBtn} onPress={resetAllFilters}>
                                        <Text style={styles.emptyResetText}>Reset Filters</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        ) : null
                    }
                    renderItem={(rooms) => {

                        if (rooms.item?.__type === "summary") return (
                            <LinearGradient
                                colors={["#FFFFFF", "#E7F1FF"]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.summaryCard}
                            >
                                <View style={styles.cardTopRow}>
                                    <View style={styles.cardContent}>
                                        <Text style={styles.cardTitle}>Total Pending</Text>

                                        <Text style={[styles.cardValue,]}>
                                            ₹

                                            <AnimatedNumber value={consolidateInvoice?.invoiceHeader?.totalAmount} />
                                        </Text>
                                    </View>

                                    <View style={styles.gapLine} />

                                    <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                                        <View style={styles.subcard}>
                                            <Text style={styles.subText}>Tenants</Text>
                                            <Text style={styles.subvalueTxt}>{consolidateInvoice?.invoiceHeader?.totalTenants || "N/A"}</Text>
                                        </View>

                                        <View style={styles.subcard}>
                                            <Text style={styles.subText}>Invoices</Text>
                                            <Text style={styles.subvalueTxt}>{consolidateInvoice?.invoiceHeader?.totalInvoices || "N/A"}</Text>
                                        </View>

                                        <View style={styles.subcard}>
                                            <Text style={styles.subText}>Overdue</Text>
                                            <Text style={styles.subvalueTxt}>{consolidateInvoice?.invoiceHeader?.overdueInvoicesCount}</Text>
                                        </View>
                                    </View>


                                </View>
                            </LinearGradient>
                        );

                        if (rooms.item?.__type === "filters") return (
                            <View style={styles.stickyFilterWrap}>
                            <View style={styles.stickyFilterRow}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', }}>
                                    <TouchableOpacity
                                        style={[styles.filterBox, appliedStatus.length > 0 && styles.filterBoxActive]}
                                        onPress={() => {
                                            setTempStatus(appliedStatus)
                                            setStatusSheetOpen(true)
                                        }}>
                                        <Text style={appliedStatus.length > 0 && styles.filterBoxActiveText}>Status</Text>
                                        <Image
                                            source={DownArrow}
                                            style={{ width: 14, height: 14, marginLeft: 5 }}
                                        />
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.filterBox, { marginLeft: 8 }, appliedFloor.length > 0 && styles.filterBoxActive]}
                                        onPress={() => {
                                            setTempFloor(appliedFloor)
                                            setShowFloorFilter(true)
                                        }}>
                                        <Text style={appliedFloor.length > 0 && styles.filterBoxActiveText}>Floor</Text>
                                        <Image
                                            source={DownArrow}
                                            style={{ width: 14, height: 14, marginLeft: 5 }}
                                        />
                                    </TouchableOpacity>
                                </View>

                                <TouchableOpacity style={{
                                    borderWidth: 1, borderColor: "#E2E2E2", borderRadius: 10,
                                    paddingVertical: 4, paddingHorizontal: 8
                                }}
                                    onPress={() => setShowCommonFilter(true)}>
                                    <Image source={FilterIcon} style={{ width: 20, height: 20 }} />
                                </TouchableOpacity>
                            </View>

                            {/* Applied Status / Floor filters */}
                            {hasTopFilters && (
                                <View style={styles.appliedRow}>
                                    <ScrollView
                                        horizontal
                                        showsHorizontalScrollIndicator={false}
                                        style={{ flex: 1 }}
                                        contentContainerStyle={{ alignItems: 'center' }}
                                    >
                                        {appliedStatusLabels.length > 0 && (
                                            <View style={styles.chip}>
                                                <Text style={styles.chipText}>
                                                    Status : {appliedStatusLabels.join(", ")}
                                                </Text>
                                            </View>
                                        )}

                                        {appliedFloorLabels.length > 0 && (
                                            <View style={styles.chip}>
                                                <Text style={styles.chipText}>
                                                    Floor : {appliedFloorLabels.join(", ")}
                                                </Text>
                                            </View>
                                        )}
                                    </ScrollView>

                                    <TouchableOpacity onPress={resetTopFilters} style={{ marginLeft: 8 }}>
                                        <Text style={styles.resetTextSmall}>Reset</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                            </View>
                        );

                        return (
                            <>
                                <View style={{ marginTop: 5, marginBottom: 8 }}>
                                    <Text style={{ fontSize: 18, fontFamily: 'Gilroy-Semibold', color: '#4B4B4B' }}>{rooms?.item?.floorName}</Text>
                                </View>


                                <FlatList data={rooms.item?.rooms}
                                    scrollEnabled={false}
                                    keyExtractor={(rooms) => rooms?.roomId}
                                    renderItem={(i) => {

                                        return (
                                            <FlatList
                                                data={i.item?.beds}
                                                scrollEnabled={false}
                                                keyExtractor={(i) => i.bedId}
                                                renderItem={beds => {

                                                    return (
                                                        <>
                                                            <TouchableOpacity
                                                                style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, alignItems: 'center' }}
                                                                activeOpacity={0.7}
                                                                onPress={() => setSelectedTenant({
                                                                    bed: beds.item,
                                                                    roomName: i.item?.roomName,
                                                                    floorName: rooms.item?.floorName,
                                                                })}>

                                                                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 10 }}>

                                                                    <View style={{
                                                                        width: 45, height: 45, backgroundColor: '#eef2fe', alignItems: 'center',
                                                                        justifyContent: 'center', borderRadius: 22.5, marginRight: 7, overflow: 'hidden'
                                                                    }}>
                                                                        {beds?.item?.tenantProfilePic ?
                                                                            <Image
                                                                                source={typeof beds?.item?.tenantProfilePic === 'string'
                                                                                    ? { uri: beds?.item?.tenantProfilePic }
                                                                                    : beds?.item?.tenantProfilePic}
                                                                                style={{ width: 45, height: 45, borderRadius: 22.5 }} />
                                                                            : <Text style={{ fontSize: 16, fontFamily: 'Gilroy-Bold' }}>
                                                                                {beds?.item?.tenantInitials}</Text>}
                                                                    </View>

                                                                    <View style={{ flex: 1 }}>
                                                                        <Text numberOfLines={1} style={{ fontSize: 16, fontFamily: 'Gilroy-Semibold', color: '#222222' }}>{beds.item?.tenantName}</Text>
                                                                        <View style={{ flexDirection: 'row', marginTop: 5, alignItems: 'center' }}>
                                                                            <View style={[styles.stayDetailSeg, { flexShrink: 1 }]}>
                                                                                <Image source={DoorIcon} style={styles.iconsstyle} />
                                                                                <Text numberOfLines={1} style={[styles.stayDetailTxt, { flexShrink: 1 }]}>{i.item?.roomName}</Text>
                                                                            </View>

                                                                            <View style={[styles.stayDetailSeg, { marginLeft: 6, flexShrink: 1 }]}>
                                                                                <Image source={BedIcon} style={styles.iconsstyle} />
                                                                                <Text numberOfLines={1} style={[styles.stayDetailTxt, { flexShrink: 1 }]}>{beds.item?.bedName}</Text>
                                                                            </View>

                                                                            <Text style={[styles.statusTxt,
                                                                            {
                                                                                color: beds.item?.status === "Pending" ? "#E02D2D" : "#D98500",
                                                                                backgroundColor: beds.item?.status === "Pending" ? "#FFF5F5" : "#FFF4E0"
                                                                            }
                                                                            ]}>

                                                                                {beds.item?.status}</Text>
                                                                        </View>
                                                                    </View>
                                                                </View>

                                                                <View style={{ alignItems: 'flex-end' }}>

                                                                    <Text style={{ fontSize: 17, fontFamily: 'Gilroy-Semibold', color: '#222222' }}>{beds?.item?.totalPendingAmount}</Text>
                                                                    <Text style={styles.ivcTxt}>{beds.item?.invoiceCount} {beds.item?.invoiceCount === 1 ? 'invoice' : 'invoices'}</Text>

                                                                </View>


                                                            </TouchableOpacity>

                                                            <View style={{ borderBottomWidth: 0.8, marginVertical: 10, borderColor: '#EFEFEF' }} />
                                                        </>
                                                    )
                                                }} />


                                        )
                                    }} />
                            </>
                        )

                    }} />

                {/* {activeTab === "List View" && ( */}
                <View style={styles.exportWrapper}>
                    <TouchableOpacity
                        style={[styles.exportBtn, !isExportAllow && { opacity: 0.4 }]}
                        disabled={!isExportAllow}
                        // style={styles.exportBtn}
                        onPress={openExportPage}
                    >
                        <Text style={styles.exportText}>Export PDF</Text>
                    </TouchableOpacity>
                </View>
                {/* )} */}

                <FilterBottomSheet
                    visible={statusSheetOpen}
                    title="Collection Status"
                    options={statusOptions || []}
                    selectedValues={tempStatus}
                    setSelectedValues={setTempStatus}

                    onReset={async () => {
                        //   setTempStatus([]);
                        //   setBillStatus([]);
                        setStatusSheetOpen(false);
                        // setTempStatus(null)
                        setTempStatus([])
                        setAppliedStatus([])
                        //   setFromDate(null);
                        //   setToDate(null);
                        //   setBillStatus([]);
                        //   setType([]);
                        //   setMode([]);
                        //   setCreatedBy([]);

                        //   setAppliedFilters(null);
                        //   setFilterError("")
                        //   setBillsPage(1)
                        //   setHasMoreBills(true)

                        // await fetchConsolidatedReports();
                        // Keep Floor + other filters, only clear Status
                        await applyTopFilter({ paymentStatus: [] });
                    }}

                    onApply={async () => {
                        //   setBillStatus(tempStatus);
                        setStatusSheetOpen(false);
                        setAppliedStatus(tempStatus || [])

                        await applyTopFilter({ paymentStatus: tempStatus || [] });
                    }}

                    onClose={() => setStatusSheetOpen(false)}
                // isSingleSelect={true}
                />


                <FilterBottomSheet
                    visible={showFloorFilter}
                    title="Floor"
                    options={floorOptions || []}
                    selectedValues={tempFloor}
                    setSelectedValues={setTempFloor}

                    onReset={async () => {
                        //   setTempStatus([]);
                        //   setBillStatus([]);
                        setShowFloorFilter(false);
                        // setTempFloor(null)
                        setTempFloor([])
                        setAppliedFloor([])
                        // Keep Status + other filters, only clear Floor
                        await applyTopFilter({ floorIds: [] });
                        //   setFromDate(null);
                        //   setToDate(null);
                        //   setBillStatus([]);
                        //   setType([]);
                        //   setMode([]);
                        //   setCreatedBy([]);

                        //   setAppliedFilters(null);
                        //   setFilterError("")
                        //   setBillsPage(1)
                        //   setHasMoreBills(true)

                        //   await applyTopFilters({
                        //     paymentStatus: [],
                        //     selectedType: type,
                        //     selectedMode: mode,
                        //     selectedCreatedBy: createdBy,
                        //   });
                    }}

                    onApply={async () => {
                        //   setBillStatus(tempStatus);
                        setShowFloorFilter(false);
                        setAppliedFloor(tempFloor || [])

                        await applyTopFilter({ floorIds: tempFloor || [] });
                    }}

                    onClose={() => setShowFloorFilter(false)}
                // isSingleSelect={true}
                />


                <ConsolidatedFilterSheet
                    visible={showCommonFilter}
                    filterOptions={consolidateInvoice?.filters}
                    value={{
                        ...appliedCommon,
                        paymentStatus: appliedStatus || [],
                        floorIds: appliedFloor || [],
                    }}
                    onApply={async (next) => {
                        const { paymentStatus, floorIds, ...common } = next
                        setTempStatus(paymentStatus)
                        setTempFloor(floorIds)
                        setAppliedStatus(paymentStatus || [])
                        setAppliedFloor(floorIds || [])
                        setAppliedCommon(common)
                        setShowCommonFilter(false)
                        onPeriodChange?.(common.period || null)
                        await applyTopFilter({ ...common, paymentStatus, floorIds })
                    }}
                    onResetAll={resetAllFilters}
                    onClose={() => setShowCommonFilter(false)}
                />

                <ConsolidatedTenantSheet
                    tenant={selectedTenant}
                    onClose={() => setSelectedTenant(null)}
                />


            </View>
        </>
    )

}
export default ConsolidatedViewInvoice;


const styles = StyleSheet.create({
    container: {
        flex: 1
    },
    summaryCard: {
        width: "100%",
        height: 120,
        backgroundColor: "#fff",
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,

        borderWidth: 1,
        borderColor: "#EEF2F6",

        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 2,
        marginTop: 3,

        marginRight: 12,
        //  marginTop: 5
    },
    cardTopRow: {

        flex: 1,
    },
    cardContent: {
        // flex: 1,

        justifyContent: 'space-between',
        flexDirection: 'row', alignItems: 'center'
    },

    iconBox: {
        width: 42,
        height: 42,
        borderRadius: 12,
        backgroundColor: "#fff",

        justifyContent: "center",
        alignItems: "center",

        borderWidth: 1,
        borderColor: "#E5E7EB",

        shadowColor: "#000",
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,

        flexShrink: 0,
    },
    cardIcon: { width: 20, height: 20 },
    cardTitle: {
        fontSize: 16,
        color: "#4B5563",
        fontFamily: "Gilroy-Medium",
        flexShrink: 1,
    },

    cardValue: {
        marginTop: 5,
        fontSize: 18,
        color: "#111827",
        fontFamily: "Gilroy-Bold",
        flexShrink: 1,
    },

    cardRow: {
        paddingLeft: 5,
        paddingTop: 8,
        // paddingBottom: 0,
        marginBottom: 5, alignItems: "flex-start",
    },
    gapLine: {
        borderColor: '#E3E9F5',
        // marginVertical:20,
        marginTop: 12,
        borderWidth: 0.8
    },
    subcard: { flex: 1 },
    subText: {
        fontSize: 14, fontFamily: 'Gilroy-Medium', color: '#6B7280'
    },
    subvalueTxt: {
        fontSize: 18, fontFamily: 'Gilroy-Semibold', marginTop: 4
    },
    iconsstyle: {
        width: 16, height: 16, marginRight: 5
    },
    stayDetailSeg:
        { flexDirection: 'row', alignItems: 'center' },
    stayDetailTxt: {
        fontSize: 13, fontFamily: 'Gilroy-Medium'
    },
    ivcTxt: {
        fontSize: 13, fontFamily: 'Gilroy-Medium',
        color: '#8A8A8A', marginTop: 4
    },
    statusTxt: {
        fontSize: 11, fontFamily: 'Gilroy-Medium',
        marginLeft: 8, paddingVertical: 2, paddingHorizontal: 6,
        borderRadius: 8, overflow: 'hidden'
    },
    filterBox: {
        borderWidth: 1, borderColor: '#E2E2E2',
        borderRadius: 10, paddingVertical: 4,
        paddingHorizontal: 14, flexDirection: 'row',
        alignItems: 'center'
    },
    stickyFilterWrap: {
        backgroundColor: '#FFFFFF', // solid so rows don't show through while pinned
    },
    stickyFilterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 10,
        paddingBottom: 8,
        backgroundColor: '#FFFFFF', // solid so rows don't show through while pinned
    },
    filterBoxActive: {
        borderColor: '#1D4ED8',
        backgroundColor: '#EEF4FF',
    },
    filterBoxActiveText: {
        color: '#1D4ED8',
        fontFamily: 'Gilroy-Semibold',
    },
    appliedRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingBottom: 8,
    },
    chip: {
        backgroundColor: "#EEF4FF",
        borderRadius: 18,
        paddingHorizontal: 12,
        paddingVertical: 6,
        marginRight: 8,
    },
    chipText: {
        color: "#2D6CDF",
        fontSize: 12,
        fontFamily: "Gilroy-Semibold",
    },
    resetTextSmall: { color: "#2D6CDF", fontFamily: "Gilroy-Semibold" },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
        marginTop: 40,
    },
    emptyIcon: {
        width: 200,
        height: 100,
    },
    emptyTitle: {
        marginTop: 4,
        fontSize: 18,
        color: '#111827',
        fontFamily: 'Gilroy-Bold',
    },
    emptySubTitle: {
        marginTop: 6,
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
        fontFamily: 'Gilroy-Medium',
    },
    emptyResetBtn: {
        marginTop: 14,
        paddingHorizontal: 18,
        paddingVertical: 8,
        borderRadius: 10,
        backgroundColor: '#EEF2FF',
    },
    emptyResetText: {
        color: '#1D4ED8',
        fontSize: 14,
        fontFamily: 'Gilroy-Semibold',
    },
    sheetOverlay: {
        position: "absolute",
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: "rgba(0,0,0,0.4)",
        justifyContent: "flex-end",
        zIndex: 9999,
    },
    bottomSheet: {
        backgroundColor: "#fff",
        padding: 20,
        borderTopLeftRadius: 25,
        borderTopRightRadius: 25,
    },

    transactionSheet: {
        backgroundColor: "#fff",
        padding: 20,
        borderTopLeftRadius: 25,
        borderTopRightRadius: 25,
        paddingBottom: 30,
        minHeight: 400,
    },
    exportWrapper: {
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 3,
        paddingBottom: 45, // 🔥 Android navigation bar safe
        backgroundColor: "#fff",
    },

    exportBtn: {
        backgroundColor: "#1D4ED8",
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: "center",
    },



    exportText: {
        color: "#fff",
        fontWeight: "600",
        fontSize: 15,
    },


})