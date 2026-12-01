import React, { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator, Animated, Image, NativeModules, Platform, StatusBar,
    StyleSheet, Text, TouchableOpacity, View,
} from "react-native";
import { WebView } from "react-native-webview";
import { useNavigation, useRoute } from "@react-navigation/native";
import ArrowLeft from "../../../Assets/Images/Arrow_left.png";
import ShareIcon from "../../../Assets/Images/share.png";
import DownloadIcon from "../../../Assets/Images/download.png";

const { CommonModule } = NativeModules;

// PDF link comes from ExportConsolidatedView → downloadConsolidatedInvoice
const ConsolidatedPdfPreview = () => {
    const navigation = useNavigation();
    const url = useRoute()?.params?.url || "";

    const [loading, setLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const fade = useRef(new Animated.Value(0)).current;

    // Android WebView can't open PDFs directly → Google Docs viewer
    const viewerUri = Platform.OS === "android"
        ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`
        : url;

    useEffect(() => {
        Animated.timing(fade, { toValue: loading ? 0 : 1, duration: 300, useNativeDriver: true }).start();
    }, [loading]);

    const onLoaded = () => setLoading(false);
    const reload = () => { setLoading(true); setReloadKey(k => k + 1); };

    return (
        <View style={styles.main}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Image source={ArrowLeft} style={styles.backIcon} />
                </TouchableOpacity>
                <Text style={styles.title}>Preview</Text>
                <TouchableOpacity onPress={reload}>
                    <Text style={styles.reload}>Reload</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.viewer}>
                {url ? (
                    <Animated.View style={{ flex: 1, opacity: fade }}>
                        <WebView
                            key={reloadKey}
                            source={{ uri: viewerUri }}
                            onLoadEnd={onLoaded}
                            onError={onLoaded}
                        />
                    </Animated.View>
                ) : (
                    <Text style={styles.empty}>PDF link not available</Text>
                )}
                {loading && !!url && (
                    <ActivityIndicator style={StyleSheet.absoluteFill} size="large" color="#1D4ED8" />
                )}
            </View>

            <View style={styles.footer}>
                <TouchableOpacity style={styles.shareBtn} disabled={!url}
                    onPress={() => CommonModule?.downloadAndShareFile?.(url)}>
                    <Image source={ShareIcon} style={styles.btnIcon} />
                    <Text style={styles.shareText}>Share</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.downloadBtn} disabled={!url}
                    onPress={() => CommonModule?.downloadAndViewDocument?.(url)}>
                    <Image source={DownloadIcon} style={[styles.btnIcon, { tintColor: "#FFFFFF" }]} />
                    <Text style={styles.downloadText}>Download PDF</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};
export default ConsolidatedPdfPreview;

const styles = StyleSheet.create({
    main: { flex: 1, backgroundColor: "#E9EBEF" },
    header: {
        flexDirection: "row", alignItems: "center", backgroundColor: "#FFFFFF",
        paddingHorizontal: 16, paddingBottom: 12,
        paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 10 : 50,
    },
    backIcon: { width: 22, height: 22, marginRight: 10 },
    title: { flex: 1, fontSize: 20, fontFamily: "Gilroy-Bold", color: "#18181B" },
    reload: { fontSize: 14, color: "#1D4ED8", fontFamily: "Gilroy-Semibold" },
    viewer: { flex: 1, margin: 12, borderRadius: 6, overflow: "hidden", backgroundColor: "#FFFFFF", justifyContent: "center" },
    empty: { textAlign: "center", fontSize: 14, color: "#71717A", fontFamily: "Gilroy-Medium" },
    footer: {
        flexDirection: "row", backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingTop: 12,
        paddingBottom: Platform.OS === "android" ? 45 : 30,
    },
    shareBtn: {
        flex: 1, height: 50, borderRadius: 10, marginRight: 10, borderWidth: 1, borderColor: "#E5E7EB",
        backgroundColor: "#F4F4F5", flexDirection: "row", alignItems: "center", justifyContent: "center",
    },
    downloadBtn: {
        flex: 1, height: 50, borderRadius: 10, backgroundColor: "#1D4ED8",
        flexDirection: "row", alignItems: "center", justifyContent: "center",
    },
    btnIcon: { width: 18, height: 18, marginRight: 8 },
    shareText: { fontSize: 15, color: "#18181B", fontFamily: "Gilroy-Semibold" },
    downloadText: { fontSize: 15, color: "#FFFFFF", fontFamily: "Gilroy-Semibold" },
});
