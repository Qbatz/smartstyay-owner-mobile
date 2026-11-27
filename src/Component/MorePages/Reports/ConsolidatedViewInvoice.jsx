import React, { useContext, useEffect, useRef, useState } from "react";
import { Animated, Dimensions, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useHasPermission } from "../../../Utils/useHasPermission";
import { UseSetting } from "../../../Context/SettingContext";
import { CommonContexts } from "../../../Context/CommonContext";
import LinearGradient from "react-native-linear-gradient";
import DoorIcon from "../../../Assets/Images/doorIcon.png"
import BedIcon from "../../../Assets/Images/bedReportsIcon.png"


const { width } = Dimensions.get("window");
// const CARD_WIDTH = width * 0.44
const ConsolidatedViewInvoice = ({ }) => {


    const { activeHostelId, } = useContext(CommonContexts);
    const { consolidatedInvoiceList, consolidateInvoice } = UseSetting()

    console.log("silalna", consolidateInvoice)

    const {
        canWriteModule: canWriteReports,
        canReadModule: canReadReports,
        canUpdateModule: canUpdateReports,
        canDeleteModule: canDeleteReports,
    } = useHasPermission("Reports")

    const fetchConsolidatedReports = async () => {
        const res = await consolidatedInvoiceList(activeHostelId)
        console.log("newlistof", res)
    }

    useEffect(() => {
        fetchConsolidatedReports()
    }, [])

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

    return (

        <View style={styles.container}>
            <LinearGradient
                colors={["#FFFFFF", "#E7F1FF"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.summaryCard}
            >
                <View style={styles.cardTopRow}>
                    <View style={styles.cardContent}>
                        <Text style={styles.cardTitle}>car</Text>

                        <Text style={[styles.cardValue,]}>
                            ₹

                            <AnimatedNumber value={consolidateInvoice?.invoiceHeader?.totalAmount} />
                        </Text>
                    </View>

                    <View style={styles.gapLine} />

                    <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                        <View style={styles.subcard}>
                            <Text style={styles.subText}>Tenants</Text>
                            <Text style={styles.subvalueTxt}>7</Text>
                        </View>

                        <View style={styles.subcard}>
                            <Text style={styles.subText}>Invoices</Text>
                            <Text style={styles.subvalueTxt}>9</Text>
                        </View>

                        <View style={styles.subcard}>
                            <Text style={styles.subText}>Overdue</Text>
                            <Text style={styles.subvalueTxt}>7</Text>
                        </View>
                    </View>


                </View>
            </LinearGradient>

            <View style={{flexDirection:'row',alignItems:'center',marginTop:10}}>
                <TouchableOpacity style={styles.filterBox}>
                    <Text>Status</Text>
                </TouchableOpacity>

                 <TouchableOpacity  style={[styles.filterBox,{marginLeft:8}]}>
                    <Text>Floor</Text>
                </TouchableOpacity>
            </View>

            <FlatList
                data={consolidateInvoice?.floors}
                keyExtractor={(item) => item?.floorId}
                contentContainerStyle={{ flexGrow: 1, paddingBottom: 80 }}
                showsVerticalScrollIndicator={false}
                renderItem={(rooms) => {
                    { console.log("reallypar", rooms) }
                    return (
                        <>
                            <View style={{ marginTop: 5, marginBottom: 8 }}>
                                <Text style={{ fontSize: 18, fontFamily: 'Gilroy-Semibold', color: '#4B4B4B' }}>{rooms?.item?.floorName}</Text>
                            </View>


                            <FlatList data={rooms.item?.rooms}
                                keyExtractor={(rooms) => rooms?.roomId}
                                renderItem={(i) => {
                                    { console.log("pinana", i) }
                                    return (
                                        <FlatList
                                            data={i.item?.beds}
                                            keyExtractor={(i) => i.bedId}
                                            renderItem={beds => {
                                                { console.log("bedy", beds) }
                                                return (
                                                    <>
                                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical:5,alignItems:'center' }}>

                                                            <View>

                                                                <Text style={{ fontSize: 16, fontFamily: 'Gilroy-Semibold', color: '#222222' }}>{beds.item?.tenantName}</Text>
                                                                <View style={{ flexDirection: 'row', marginTop: 5,alignItems:'center' }}>
                                                                    <View style={styles.stayDetailSeg}>
                                                                        <Image source={DoorIcon} style={styles.iconsstyle} />
                                                                        <Text style={styles.stayDetailTxt}>{i.item?.roomName}</Text>
                                                                    </View>

                                                                    <View style={[styles.stayDetailSeg, { marginLeft: 6 }]}>
                                                                        <Image source={BedIcon} style={styles.iconsstyle} />
                                                                        <Text style={styles.stayDetailTxt}>{beds.item?.bedName}</Text>
                                                                    </View>

                                                                    <Text style={[styles.statusTxt,
                                                                        {color: beds.item?.status === "Pending" ? "#E02D2D" : "#D98500",
                                                                            backgroundColor : beds.item?.status === "Pending" ? "#FFF5F5" : "#FFF4E0"
                                                                         }
                                                                    ]}>
                                                                        
                                                                        {beds.item?.status}</Text>
                                                                </View>
                                                            </View>

                                                            <View>

                                                                 <Text style={{ fontSize: 17, fontFamily: 'Gilroy-Semibold', color: '#222222' }}>{beds?.item?.totalPendingAmount}</Text>
                                                                 <Text style={styles.ivcTxt}>{beds.item?.invoiceCount} invoice</Text>

                                                            </View>

                                                           
                                                        </View>

                                                        <View style={{ borderBottomWidth: 0.8, marginVertical: 10, borderColor: '#EFEFEF' }} />
                                                    </>
                                                )
                                            }} />


                                    )
                                }} />
                        </>
                    )

                }} />

        </View>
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
        marginTop:3,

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
    stayDetailTxt:{
        fontSize:13,fontFamily:'Gilroy-Medium'
    },
    ivcTxt:{
        fontSize:13,fontFamily:'Gilroy-Medium',
        color:'#8A8A8A',marginTop:4
    },
    statusTxt:{
        fontSize:11,fontFamily:'Gilroy-Medium',
        marginLeft:8,paddingVertical:2,paddingHorizontal:6,
        borderRadius:8
    },
    filterBox:{
        borderWidth:1,borderColor:'#E2E2E2',
        borderRadius:8,paddingVertical:5,
        paddingHorizontal:14
    }

})