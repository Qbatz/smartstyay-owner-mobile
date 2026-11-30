import React, { useMemo, useState } from "react";
import {
    ActivityIndicator,
    Image,
    NativeModules,
    Platform,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { WebView } from "react-native-webview";
import { useNavigation, useRoute } from "@react-navigation/native";
import ArrowLeft from "../../../Assets/Images/Arrow_left.png";
import ShareIcon from "../../../Assets/Images/share.png";
import DownloadIcon from "../../../Assets/Images/download.png";
import InfoIcon from "../../../Assets/Images/InfoIcon.png";

const { CommonModule } = NativeModules;

// PDF link comes from POST /v2/reports/download/invoice/consolidated/{hostelId}
// (called in ExportConsolidatedView via UseSetting().downloadConsolidatedInvoice).
const ConsolidatedPdfPreview = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const url = route?.params?.url || "";

    const [webLoading, setWebLoading] = useState(true);
    const [webError, setWebError] = useState(false);
    const [busy, setBusy] = useState(false);

    const fileName = useMemo(() => {
        const last = decodeURIComponent(String(url).split("?")[0].split("/").pop() || "");
        return last.toLowerCase().endsWith(".pdf") ? last : "Pending-Collection-Sheet.pdf";
    }, [url]);

    // Android WebView can't render PDFs itself → use the Google Docs viewer there.
    const viewerUri = Platform.OS === "android"
        ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`
        : url;

    const runNative = async (method) => {
        if (!url || busy || !CommonModule?.[method]) return;
        setBusy(true);
        try {
            await CommonModule[method](url);
        } catch (e) {
            console.log(`${method} failed`, e);
        } finally {
            setBusy(false);
        }
    };

    return (
        <View style={styles.main}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerRow}>
                    <TouchableOpacity onPress={() => navigation.goBack()}>
                        <Image source={ArrowLeft} style={styles.backIcon} />
                    </TouchableOpacity>
                    <Text style={styles.title}>Preview</Text>
                </View>
                <Text style={styles.fileName} numberOfLines={1}>{fileName}</Text>
            </View>

            {/* PDF */}
            <View style={styles.viewer}>
                {url && !webError ? (
                    <WebView
                        source={{ uri: viewerUri }}
                        style={styles.webview}
                        originWhitelist={["*"]}
                        onLoadStart={() => setWebLoading(true)}
                        onLoadEnd={() => setWebLoading(false)}
                        onError={() => { setWebLoading(false); setWebError(true); }}
                        scalesPageToFit
                        setBuiltInZoomControls
                        setDisplayZoomControls={false}
                    />
                ) : (
                    <View style={styles.center}>
                        <Text style={styles.errorText}>Unable to load the PDF preview.</Text>
                        {!!url && (
                            <TouchableOpacity onPress={() => { setWebError(false); setWebLoading(true); }}>
                                <Text style={styles.retryText}>Retry</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                )}
                {webLoading && !!url && !webError && (
                    <View style={[StyleSheet.absoluteFill, styles.center]}>
                        <ActivityIndicator size="large" color="#1D4ED8" />
                    </View>
                )}
            </View>

            <View style={styles.hintRow}>
                <Image source={InfoIcon} style={styles.hintIcon} />
                <Text style={styles.hintText}>Pinch to zoom · Rotate phone for full width</Text>
            </View>

            {/* Footer */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.shareBtn, (!url || busy) && styles.disabled]}
                    disabled={!url || busy}
                    onPress={() => runNative("downloadAndShareFile")}
                >
                    <Image source={ShareIcon} style={styles.btnIcon} />
                    <Text style={styles.shareText}>Share</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.downloadBtn, (!url || busy) && styles.disabled]}
                    disabled={!url || busy}
                    onPress={() => runNative("downloadAndViewDocument")}
                >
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
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 16,
        paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 10 : 50,
        paddingBottom: 12,
    },
    headerRow: { flexDirection: "row", alignItems: "center" },
    backIcon: { width: 22, height: 22, marginRight: 10 },
    title: { fontSize: 20, fontFamily: "Gilroy-Bold", color: "#18181B" },
    fileName: { marginTop: 6, fontSize: 13, color: "#71717A", fontFamily: "Gilroy-Medium" },

    viewer: {
        flex: 1,
        margin: 16,
        marginBottom: 8,
        borderRadius: 6,
        overflow: "hidden",
        backgroundColor: "#FFFFFF",
    },
    webview: { flex: 1, backgroundColor: "#FFFFFF" },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    errorText: { fontSize: 14, color: "#71717A", fontFamily: "Gilroy-Medium" },
    retryText: { marginTop: 10, fontSize: 14, color: "#1D4ED8", fontFamily: "Gilroy-Semibold" },

    hintRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginBottom: 10 },
    hintIcon: { width: 14, height: 14, marginRight: 6, tintColor: "#71717A" },
    hintText: { fontSize: 13, color: "#71717A", fontFamily: "Gilroy-Medium" },

    footer: {
        flexDirection: "row",
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 16, paddingTop: 12,
        paddingBottom: Platform.OS === "android" ? 45 : 30,
    },
    shareBtn: {
        flex: 1, height: 50, borderRadius: 10, marginRight: 10,
        borderWidth: 1, borderColor: "#E5E7EB", backgroundColor: "#F4F4F5",
        flexDirection: "row", alignItems: "center", justifyContent: "center",
    },
    downloadBtn: {
        flex: 1, height: 50, borderRadius: 10,
        backgroundColor: "#1D4ED8",
        flexDirection: "row", alignItems: "center", justifyContent: "center",
    },
    disabled: { opacity: 0.5 },
    btnIcon: { width: 18, height: 18, marginRight: 8 },
    shareText: { fontSize: 15, color: "#18181B", fontFamily: "Gilroy-Semibold" },
    downloadText: { fontSize: 15, color: "#FFFFFF", fontFamily: "Gilroy-Semibold" },
});
