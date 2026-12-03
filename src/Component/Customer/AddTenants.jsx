import React, { useState, useCallback, useContext, useRef } from "react";
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, TextInput, Image, BackHandler, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard } from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import ArrowLeft from "../../Assets/Images/Arrow_left.png";
import Profile from "../../Assets/Images/Tenant_inactive.png";
// import Profile from "../../Assets/Images/profile.png";
import DownArrow from "../../Assets/Images/direction-down.png";
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { useCustomer } from "../../Context/CustomerContext";
import { CommonContexts } from "../../Context/CommonContext";
import SuccessModal from "../../ToastFile/ToastPage";
import ErrorMessage from "../ErrorMessagr/Errormessagestyle";
import ImagePickerSheet from "./CustomerOverview/ImagePickerSheet";
import dayjs from "dayjs";
import { Calendar } from "react-native-calendars";
import Loader from "../Loader/Loader";
import LeavePageScreen from "../../ToastFile/LeavePageScreen";
import InputComponent from "../MorePages/InputComponent"
import DropdownComponent from "../MorePages/DropdownComponent";
import DatePickerComponent from "../MorePages/DatePickerComponent";



export default function AddTenant() {
    const { addCustomer, loading } = useCustomer();
    const { activeHostelId } = useContext(CommonContexts);
    const navigation = useNavigation();
    const [step, setStep] = useState(1);
    const [selectedImage, setSelectedImage] = useState(null);

    const [modalType, setModalType] = useState("success");
    const [showSuccess, setShowSuccess] = useState(false);
    const [message, setMessage] = useState("");
    const [nameError, setNameError] = useState("")
    const [mobileError, setMobileError] = useState("")
    const [emailError, setEmailError] = useState("")
    const [pincodeError, setPincodeError] = useState("");
    const [stateSearch, setStateSearch] = useState("");
    const stateInputRef = useRef(null);
    const [countryOpen, setCountryOpen] = useState(false);
    const [selectedCountry, setSelectedCountry] = useState({ code: "+91", label: "India", });
    const [isSubmitClicked, setIsSubmitClicked] = useState(false)
    const [walkinDate, setWalkinDate] = useState(null)
    const [showCalendar, setShowCalendar] = useState(false)
    const [isMobileFocused, setIsMobileFocused] = useState(false);

    const [basicDetails, setBasicDetails] = useState({
        firstName: "",
        lastName: "",
        mobile: "",
        email: "",
    });
    console.log("basicDetails", basicDetails)
    const [addressDetails, setAddressDetails] = useState({
        flat: "",
        area: "",
        landmark: "",
        pincode: "",
        city: "",
        state: "",
    });

    const [showLeavePageScreen, setShowLeavePageScreen] = useState(false);

    const countryList = [
        { label: "India", code: "+91" },
        { label: "United States", code: "+1" },
        { label: "United Kingdom", code: "+44" },
        { label: "Australia", code: "+61" },
        { label: "Canada", code: "+1" },
        { label: "Singapore", code: "+65" },
    ];


    const [showProfileSheet, setShowProfileSheet] = useState(false);


    const pickImage = () => {
        let options = {
            mediaType: 'photo',
            maxWidth: 500,
            maxHeight: 500,
            quality: 0.7,
        };

        launchImageLibrary(options, (response) => {
            if (response.didCancel) {
                console.log('User cancelled');
            } else if (response.errorMessage) {
                console.log('Error:', response.errorMessage);
            } else {
                const source = { uri: response.assets[0].uri };
                setSelectedImage(source);
            }
        });
    };


    const openCamera = () => {
        launchCamera(
            {
                mediaType: "photo",
                quality: 0.7,
            },
            (response) => {
                if (response.didCancel) return;
                if (response.assets && response.assets.length > 0) {
                    //   setProfileImage(response.assets[0]);
                    const source = { uri: response.assets[0].uri };
                    setSelectedImage(source);
                }
            }
        );
    };
    const openGallery = () => {
        launchImageLibrary(
            { mediaType: "photo", quality: 0.7 },
            async (response) => {
                if (response.didCancel) return;

                if (response.assets?.length > 0) {
                    //   const image = response.assets[0];
                    //   setProfileImage(image); // UI update
                    const source = { uri: response.assets[0].uri };
                    setSelectedImage(source);

                }
            }
        );
    };

    const handleLeaveScreen = () => {
        const hasMandatoryValue =
            basicDetails.firstName.trim() !== "" ||
            basicDetails.mobile.trim() !== "";

        if (hasMandatoryValue) {
            setShowLeavePageScreen(true);
            return;
        }

        navigation.goBack();
    };


    // useFocusEffect(
    //     useCallback(() => {
    //         const onBackPress = () => {
    //             if (step === 2) {
    //                 setStep(1);
    //                 return true;
    //             } else if (navigation.canGoBack()) {
    //                 navigation.goBack();
    //                 return true;
    //             }
    //             return false;
    //         };

    //         const subscription = BackHandler.addEventListener(
    //             "hardwareBackPress",
    //             onBackPress
    //         );

    //         return () => subscription.remove();
    //     }, [navigation, step])
    // );

    useFocusEffect(
        useCallback(() => {
            const onBackPress = () => {
                if (step === 2) {
                    setStep(1);
                    return true;
                }

                handleLeaveScreen();
                return true;
            };

            const subscription = BackHandler.addEventListener(
                "hardwareBackPress",
                onBackPress
            );

            return () => subscription.remove();
        }, [
            navigation,
            step,
            basicDetails.firstName,
            basicDetails.mobile,
        ])
    );


    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const mobileRegex = /^[1-9][0-9]{9}$/;

    const isBasicValid =
        basicDetails.firstName.trim().length > 0 &&
        mobileRegex.test(basicDetails.mobile);



    const isAddressValid =

        addressDetails.flat.trim() ||
        addressDetails.area.trim() ||
        addressDetails.landmark.trim() ||
        addressDetails.city.trim() ||
        addressDetails.pincode.trim().length === 6 ||
        selectedState !== "Select State";


    const hasAnyAddress =
        addressDetails.flat.trim().length > 0 ||
        addressDetails.area.trim().length > 0 ||
        addressDetails.landmark.trim().length > 0 ||
        addressDetails.city.trim().length > 0 ||
        addressDetails.pincode.trim().length > 0 ||
        selectedState !== "Select State";

    const [selectedState, setSelectedState] = useState(""); // final value
    const [stateQuery, setStateQuery] = useState("");       // typing value



    const [stateOpen, setStateOpen] = useState(false);
    const stateList = [
        { label: "Andhra Pradesh", value: "Andhra Pradesh" },
        { label: "Arunachal Pradesh", value: "Arunachal Pradesh" },
        { label: "Assam", value: "Assam" },
        { label: "Bihar", value: "Bihar" },
        { label: "Chhattisgarh", value: "Chhattisgarh" },
        { label: "Goa", value: "Goa" },
        { label: "Gujarat", value: "Gujarat" },
        { label: "Haryana", value: "Haryana" },
        { label: "Himachal Pradesh", value: "Himachal Pradesh" },
        { label: "Jharkhand", value: "Jharkhand" },
        { label: "Karnataka", value: "Karnataka" },
        { label: "Kerala", value: "Kerala" },
        { label: "Madhya Pradesh", value: "Madhya Pradesh" },
        { label: "Maharashtra", value: "Maharashtra" },
        { label: "Manipur", value: "Manipur" },
        { label: "Meghalaya", value: "Meghalaya" },
        { label: "Mizoram", value: "Mizoram" },
        { label: "Nagaland", value: "Nagaland" },
        { label: "Odisha", value: "Odisha" },
        { label: "Punjab", value: "Punjab" },
        { label: "Rajasthan", value: "Rajasthan" },
        { label: "Sikkim", value: "Sikkim" },
        { label: "Tamil Nadu", value: "Tamil Nadu" },
        { label: "Telangana", value: "Telangana" },
        { label: "Tripura", value: "Tripura" },
        { label: "Uttar Pradesh", value: "Uttar Pradesh" },
        { label: "Uttarakhand", value: "Uttarakhand" },
        { label: "West Bengal", value: "West Bengal" },
    ];

    // const isDateDisabled = (dateString) => {
    //     const current = dayjs(dateString, "YYYY-MM-DD");

    //     if (!selectedCustomer) return true;

    //     if (current.isAfter(dayjs(), "day")) return true;

    //     if (selectedCustomer.actualJoining) {
    //         const joining = dayjs(
    //             selectedCustomer.actualJoining,
    //             "DD/MM/YYYY"
    //         );
    //         if (current.isBefore(joining, "day")) return true;
    //     }

    //     return false;
    // };
    const isDateDisabled = (dateString) => {
        const current = dayjs(dateString, "YYYY-MM-DD");

        // Disable future dates only
        if (current.isAfter(dayjs(), "day")) {
            return true;
        }

        return false;
    };

    const handleDateChange = (dateString) => {
        setWalkinDate(dateString);
        // setDateErrmsg("");

        // if (totalErrmsg) setTotalErrmsg("");
    };


    const markedDates = {};

    for (let i = -365; i <= 365; i++) {
        const d = dayjs().add(i, "day");
        const key = d.format("YYYY-MM-DD");

        if (isDateDisabled(key)) {
            markedDates[key] = {
                disabled: true,
                disableTouchEvent: true,
                customStyles: {
                    container: {
                        backgroundColor: "#F3F4F6",
                        opacity: 0.4,
                        borderRadius: 8,
                    },
                    text: {
                        color: "#9CA3AF",
                    },
                },
            };
        }
    }

    const filteredStateList = stateList
        .filter((s) =>
            s.label.toLowerCase().includes(stateQuery.toLowerCase())
        )
        .sort((a, b) => {
            const aStart = a.label.toLowerCase().startsWith(stateQuery.toLowerCase());
            const bStart = b.label.toLowerCase().startsWith(stateQuery.toLowerCase());
            return bStart - aStart;
        });

    const isEmailValid =
        !basicDetails.email ||
        /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(basicDetails.email);


    const handleCreateTenant = async () => {
        let valid = true;


        if (!basicDetails.firstName) {
            setNameError("Please enter first name");
            valid = false;
        }


        if (!basicDetails.mobile) {
            setMobileError("Please enter mobile number");
            valid = false;
        }
        else if (basicDetails.mobile === "0000000000") {
            setMobileError("All digits cannot be zero");
            valid = false;
        }
        else if (!mobileRegex.test(basicDetails.mobile)) {
            setMobileError("Enter a valid 10 digit mobile number");
            valid = false;
        }
        else {
            setMobileError("");
        }



        if (!valid) return;


        if (basicDetails.email && emailError) {
            setStep(1);
            return;
        }
        if (!isEmailValid) {
            setEmailError("Enter a valid email address");
            setStep(1);
            return;
        }

        if (
            addressDetails.pincode &&
            (addressDetails.pincode.length !== 6 || addressDetails.pincode.startsWith("0"))
        ) {
            setPincodeError(
                addressDetails.pincode.startsWith("0")
                    ? "Pincode should not start with 0"
                    : "Pincode must be 6 digits"
            );
            return;

        }

        if (isSubmitClicked) return;

        const payloads = {

            // customerInfo: {
            //     firstName: basicDetails.firstName,
            //     mobileNumber: basicDetails.mobile,
            //     type: 1,

            //     lastName: basicDetails.lastName || "",
            //     emailId: basicDetails.email || "",
            // },

            customerInfo: {
                firstName: basicDetails.firstName,
                mobileNumber: basicDetails.mobile,
                type: 1,
                lastName: basicDetails.lastName || "",
                emailId: basicDetails.email || "",
                ...(walkinDate && {
                    walkinDate: dayjs(walkinDate).format("DD-MM-YYYY"),
                }),
            },
        };
        if (hasAnyAddress) {
            payloads.customerInfo.address = {
                ...(addressDetails.flat && { houseNo: addressDetails.flat }),
                ...(addressDetails.area && { street: addressDetails.area }),
                ...(addressDetails.landmark && { landmark: addressDetails.landmark }),
                ...(addressDetails.city && { city: addressDetails.city }),
                ...(addressDetails.pincode && {
                    pincode: Number(addressDetails.pincode),
                }),
                ...(selectedState !== "Select State" && { state: selectedState }),
            };
        }



        console.log("FINAL PAYLOAD 👉", payloads);
        try {
            setIsSubmitClicked(true)

            const res = await addCustomer(activeHostelId, payloads, selectedImage);
            console.log(res)

            if (res?.data) {
                setModalType("success");
                setMessage(res.data?.message);
                setShowSuccess(true);

                setTimeout(() => {
                    navigation.goBack();
                    setShowSuccess(false);
                    setIsSubmitClicked(false)
                }, 800);
            }

            else {
                const mobileMsg = res?.message?.mobileStatus || "";
                const emailMsg = res?.message?.emailStatus || "";

                setMobileError(mobileMsg);
                setEmailError(emailMsg);
                setIsSubmitClicked(false)

                // 🔥 IMPORTANT: Go back to step 1 if basic error
                if (mobileMsg || emailMsg) {
                    setStep(1);
                }
            }
        } catch (error) {
            console.log(error)
            setIsSubmitClicked(false)
        }
    };





    return (
        <>
            {loading && <Loader />}
            <SuccessModal visible={showSuccess} message={message} type={modalType} />
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={handleLeaveScreen}>
                        <Image source={ArrowLeft} style={styles.backIcon} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Add Walkin</Text>
                </View>


                {/* <View style={styles.stepContainer}>

                    <View style={styles.stepItem}>
                        <View
                            style={[
                                styles.stepCircle,
                                step === 1 && { backgroundColor: "#2D6CDF" },
                            ]}
                        >
                            <Text
                                style={[
                                    styles.stepNumber,
                                    step === 1 && { color: "#fff" },
                                ]}
                            >
                                1
                            </Text>
                        </View>
                        <Text
                            style={[
                                styles.stepLabel,
                                step === 1 && { color: "#2D6CDF", fontFamily: "Gilroy-Semibold" },
                            ]}
                        >
                            Basic Details
                        </Text>
                    </View>

                    {/* LINE IN CENTER */}
                {/* <View style={styles.stepLine} /> */}

                {/* STEP 2 */}
                {/* <View style={styles.stepItem}>
                        <View
                            style={[
                                styles.stepCircle,
                                step === 2 && { backgroundColor: "#2D6CDF" },
                            ]}
                        >
                            <Text
                                style={[
                                    styles.stepNumber,
                                    step === 2 && { color: "#fff" },
                                ]}
                            >
                                2
                            </Text>
                        </View>
                        <Text
                            style={[
                                styles.stepLabel,
                                step === 2 && { color: "#2D6CDF", fontFamily: "Gilroy-Semibold" },
                            ]}
                        >
                            Address Details
                        </Text>
                    </View> */}
                {/* </View> */}
                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    keyboardVerticalOffset={Platform.OS === "android" ? 0 : 0}
                >
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{
                            paddingHorizontal: 16,
                            paddingBottom: 40,
                        }}
                    >



                        {/* {step === 1 && (
                            <> */}


                        {/* <View style={styles.profileSection}>


                                    <View style={styles.profileWrapper}>
                                        <Image
                                            source={selectedImage ? selectedImage : Profile}
                                            style={styles.profileImage}
                                        />

                                        <TouchableOpacity style={styles.editIconWrapper} onPress={() => setShowProfileSheet(true)}>
                                            <Image
                                                source={require("../../Assets/Images/edit.png")}
                                                style={styles.editIcon}
                                            />
                                        </TouchableOpacity>

                                    </View>

                                    <View style={styles.profileTextBox}>
                                        <Text style={styles.profileTitle}>Profile Photo</Text>
                                        <Text style={styles.profileSub}>
                                            Add Profile Image of Vendor/Business.{"\n"}
                                            Max size of image 2 MB
                                        </Text>
                                    </View>

                                </View> */}



                        <View style={[styles.form, { marginTop: 20 }]}>
                            <Text style={styles.label}>First Name <Text style={{ color: "red" }}>*</Text></Text>
                            {/* <TextInput
                                style={{
                                    borderWidth: 1, borderColor: "#D9D9D9", borderRadius: 8, paddingHorizontal: 12,
                                    height: 50, fontSize: 14, backgroundColor: "#fff", marginBottom: 1,
                                }}
                                placeholder="Enter First Name"
                                placeholderTextColor="#A1A1A1"
                                value={basicDetails.firstName}
                                onChangeText={(t) => {
                                    const onlyLetters = t.replace(/[^a-zA-Z\s]/g, "");
                                    setBasicDetails({ ...basicDetails, firstName: onlyLetters });
                                    setNameError("")
                                }}
                            /> */}

                            <InputComponent
                                type="alphaNumeric"
                                value={basicDetails.firstName}
                                onChangeText={(t) => {
                                    setBasicDetails(prev => ({
                                        ...prev,
                                        firstName: t,
                                    }));
                                    setNameError("");
                                }}
                                placeholder="Enter First Name"
                                error={!!nameError}
                            />

                            {nameError && <ErrorMessage message={nameError} type="error" />}
                            <Text style={[styles.label, { marginTop: 12 }]}>Last Name</Text>
                            <InputComponent
                                type="alphaNumeric"
                                value={basicDetails.lastName}
                                onChangeText={(t) => {
                                    setBasicDetails(prev => ({
                                        ...prev,
                                        lastName: t,
                                    }));
                                }}
                                placeholder="Enter Last Name"
                            />
                            {/* <TextInput
                                style={styles.input}
                                placeholder="Enter Last Name"
                                placeholderTextColor="#A1A1A1"
                                value={basicDetails.lastName}
                                onChangeText={(t) => {
                                    const onlyLetters = t.replace(/[^a-zA-Z\s]/g, "");
                                    setBasicDetails({ ...basicDetails, lastName: onlyLetters });
                                }}
                            /> */}

                            {/* <Text style={styles.label}>Mobile Number <Text style={{ color: "red" }}>*</Text></Text>
                            <View style={styles.mobileWrapper}>
                                <View style={{ position: "relative" }}>
                                    <TouchableOpacity
                                        style={styles.countryDropdown}
                                        onPress={() => setCountryOpen(!countryOpen)}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.countryCodeText}>
                                            {selectedCountry.code}
                                        </Text>
                                        <Image source={DownArrow} style={styles.countryArrow} />
                                    </TouchableOpacity>

        
                                </View>

                                <TextInput
                                    style={styles.mobileInput}
                                    keyboardType="number-pad"
                                    placeholder="9876543210"
                                    placeholderTextColor="#A1A1A1"
                                    maxLength={10}
                                    value={basicDetails.mobile}
                                    onChangeText={(t) => {
                                        setBasicDetails({
                                            ...basicDetails,
                                            mobile: t.replace(/[^0-9]/g, ""),
                                        });
                                        setMobileError("");
                                    }}

                                />

                            </View>
                            {mobileError && <ErrorMessage message={mobileError} type="error" />} */}

                            <Text style={styles.label}>
                                Mobile Number <Text style={{ color: "red" }}>*</Text>
                            </Text>

                            <View
                                style={[
                                    styles.mobileWrapper,
                                    {
                                        borderColor: mobileError
                                            ? "#FF3333"
                                            : isMobileFocused
                                                ? "#0085FF"
                                                : "#D9D9D9",

                                        borderWidth: isMobileFocused ? 1.5 : 1,
                                    },
                                ]}
                            >
                                <View style={{ position: "relative" }}>
                                    <TouchableOpacity
                                        style={styles.countryDropdown}
                                        onPress={() => setCountryOpen(!countryOpen)}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.countryCodeText}>
                                            {selectedCountry.code}
                                        </Text>

                                        <Image
                                            source={DownArrow}
                                            style={styles.countryArrow}
                                        />
                                    </TouchableOpacity>
                                </View>

                                <TextInput
                                    style={styles.mobileInput}
                                    keyboardType="number-pad"
                                    placeholder="Enter Mobile Number"
                                    placeholderTextColor="#A1A1A1"
                                    maxLength={10}
                                    value={basicDetails.mobile}
                                    onFocus={() => setIsMobileFocused(true)}
                                    onBlur={() => setIsMobileFocused(false)}
                                    onChangeText={(t) => {
                                        setBasicDetails(prev => ({
                                            ...prev,
                                            mobile: t.replace(/[^0-9]/g, ""),
                                        }));
                                        setMobileError("");
                                    }}
                                />
                            </View>

                            {/* {mobileError && (
                                <ErrorMessage message={mobileError} type="error" />
                            )} */}

                            {mobileError && (
                                <ErrorMessage message={mobileError} type="error" />
                            )}


                            <Text style={[styles.label, { marginTop: 12 }]}>Email ID</Text>
                            {/* <TextInput
                                style={styles.input}
                                placeholder="Enter Email ID"
                                placeholderTextColor="#A1A1A1"
                                value={basicDetails.email}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                onChangeText={(text) => {
                                    const sanitized = text
                                        .toLowerCase()
                                        .replace(/[^a-z0-9@._+-]/g, "").replace(/\.{2,}/g, ".");

                                    setBasicDetails(prev => ({ ...prev, email: sanitized }));

                                    if (!sanitized) {
                                        setEmailError("");
                                    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(sanitized)) {
                                        setEmailError("Enter a valid email address");
                                    } else {
                                        setEmailError("");
                                    }
                                }}
                            /> */}

                            <InputComponent
                                type="email"
                                value={basicDetails.email}
                                placeholder="Enter Email ID"
                                autoCapitalize="none"
                                keyboardType="email-address"
                                error={!!emailError}
                                onChangeText={(text) => {
                                    const sanitized = text
                                        .toLowerCase()
                                        .replace(/[^a-z0-9@._+-]/g, "")
                                        .replace(/\.{2,}/g, ".");

                                    setBasicDetails(prev => ({
                                        ...prev,
                                        email: sanitized,
                                    }));

                                    if (!sanitized) {
                                        setEmailError("");
                                    } else if (
                                        !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(sanitized)
                                    ) {
                                        setEmailError("Enter a valid email address");
                                    } else {
                                        setEmailError("");
                                    }
                                }}
                            />


                            {emailError && <ErrorMessage message={emailError} type="error" />}

                            {/* 
                            <Text style={[styles.label, { marginTop: 10 }]}>Walkin Date</Text>
                            <TouchableOpacity
                                style={styles.dateBox}
                                onPress={() => {
                                    Keyboard.dismiss();  
                                    setShowCalendar(true);
                                }}

                            >
                                <Text style={styles.placeholder}>
                                    {walkinDate ? dayjs(walkinDate).format("DD-MM-YYYY") : "DD-MM-YYYY"}
                                </Text>
                                <Image source={require("../../Assets/Images/calendar.png")} style={{ width: 18, height: 18 }} />
                            </TouchableOpacity> */}

                            <View style={{ marginTop: 12 }}>
                                <DatePickerComponent
                                    label="Walkin Date"
                                    selectedDate={walkinDate}
                                    onSelect={(date) => setWalkinDate(date)}
                                    maxDate={dayjs().format("YYYY-MM-DD")}
                                    placeholder="DD-MM-YYYY"
                                    displayFormat="DD-MM-YYYY"
                                    inputStyle={{
                                        height: 50,
                                        borderRadius: 8,
                                        borderWidth: 1,
                                        borderColor: "#D9D9D9",
                                        elevation: 1,
                                        shadowOpacity: 0.06,
                                    }}
                                // iconSource={require("../../Assets/Images/calendar.png")} 
                                />
                            </View>
                        </View>


                        <View style={styles.btnRow}>


                            <TouchableOpacity
                                style={[
                                    styles.primaryBtn,
                                    // !isBasicValid && styles.primaryBtnDisabled
                                ]}
                                // disabled={!isBasicValid}
                                // onPress={() => navigation.goBack()}
                                onPress={handleLeaveScreen}
                            >
                                <Text
                                    style={[
                                        styles.primaryText,
                                        // !isBasicValid && styles.primaryTextDisabled
                                    ]}
                                >
                                    Cancel
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[
                                    styles.secondaryBtn,

                                ]}

                                onPress={handleCreateTenant}
                                disabled={isSubmitClicked}  >
                                <Text
                                    style={[
                                        styles.secondaryText

                                    ]}
                                >
                                    Add
                                </Text>
                            </TouchableOpacity>
                        </View>


                        {/* </>
                        )} */}


                        {/* STEP 2 */}
                        {/* {step === 2 && (
                            <>
                                <SafeAreaView style={styles.container1}>
                                    <ScrollView showsVerticalScrollIndicator={false} nestedScrollEnabled={true}>

                                        <View style={styles.form}>
                                            <Text style={styles.label}>Flat, House no., Building </Text>
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Enter Flat, House no., Building..."
                                                placeholderTextColor="#9CA3AF"
                                                value={addressDetails.flat}
                                                onChangeText={(t) => {
                                                    const sanitized = t.replace(/[^a-zA-Z0-9\s\-&/]/g, "");
                                                    setAddressDetails({ ...addressDetails, flat: sanitized });
                                                }}
                                            />
                                            <Text style={styles.label}>Area , Street , Sector , Village</Text>
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Enter Area"
                                                placeholderTextColor="#9CA3AF"
                                                value={addressDetails.area}
                                                onChangeText={(t) => {
                                                    const sanitized = t.replace(/[^a-zA-Z0-9\s\-/]/g, "");
                                                    setAddressDetails({ ...addressDetails, area: sanitized })
                                                }}
                                            />


                                            <Text style={styles.label}>Landmark</Text>
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Ex : Near SBI Bank"
                                                placeholderTextColor="#9CA3AF"
                                                value={addressDetails.landmark}
                                                onChangeText={(t) => {
                                                    const sanitized = t.replace(/[^a-zA-Z0-9\s]/g, "");
                                                    setAddressDetails({ ...addressDetails, landmark: sanitized })
                                                }}
                                            />

                                            <Text style={styles.label}>Pincode</Text>
                                            <TextInput
                                                style={styles.input}
                                                placeholder="123456"
                                                placeholderTextColor="#9CA3AF"
                                                keyboardType="number-pad"
                                                maxLength={6}
                                                value={addressDetails.pincode}
                                                onChangeText={(t) => {
                                                    const value = t.replace(/[^0-9]/g, "");

                                                    setAddressDetails({
                                                        ...addressDetails,
                                                        pincode: value,
                                                    });


                                                    if (!value) {
                                                        setPincodeError("");
                                                    } else if (value.startsWith("0")) {
                                                        setPincodeError("Pincode should not start with 0");
                                                    } else if (value.length < 6) {
                                                        setPincodeError("Pincode must be 6 digits");
                                                    } else {
                                                        setPincodeError("");
                                                    }
                                                }}

                                            />
                                            {pincodeError && <ErrorMessage message={pincodeError} type="error" />}

                                            <Text style={styles.label}>City</Text>
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Enter Your City Name"
                                                placeholderTextColor="#9CA3AF"
                                                value={addressDetails.city}
                                                onChangeText={(t) => {
                                                    const sanitized = t.replace(/[^a-zA-Z\s]/g, "");
                                                    setAddressDetails({ ...addressDetails, city: sanitized })
                                                }}
                                            />

                                            <Text style={styles.label}>State</Text>

                                            <View style={{ position: "relative" }}>
                                                <TextInput
                                                    style={styles.select}
                                                    placeholder="Select state"
                                                    placeholderTextColor="#9CA3AF"
                                                    value={stateOpen ? stateQuery : selectedState}

                                                    onFocus={() => {
                                                        setStateOpen(true);
                                                        setStateQuery("");   // 🔥 cursor focus panna fresh search
                                                    }}
                                                    onChangeText={(t) => {
                                                        const sanitized = t.replace(/[^a-zA-Z\s]/g, "");
                                                        setStateQuery(sanitized);    // 🔥 typing always search
                                                        setStateOpen(true);
                                                    }}
                                                />


                                                <TouchableOpacity
                                                    style={styles.arrowTouch}
                                                    activeOpacity={0.7}
                                                    onPress={() => {
                                                        Keyboard.dismiss();  // ✅ keyboard hide
                                                        setStateOpen((prev) => !prev);

                                                        // ✅ close pannumbothu query reset
                                                        if (stateOpen) setStateQuery("");
                                                    }}
                                                >
                                                    <Image source={DownArrow} style={styles.arrowIconImg} />
                                                </TouchableOpacity>


                                                {stateOpen && (
                                                    <>
                                                        <TouchableWithoutFeedback
                                                            onPress={() => {
                                                                setStateOpen(false);
                                                                setStateQuery("");
                                                            }}
                                                        >
                                                            <View style={styles.dropdownOverlay} />
                                                        </TouchableWithoutFeedback>

                                                        <View style={styles.dropdownMenu}>
                                                            <ScrollView
                                                                keyboardShouldPersistTaps="always"
                                                                nestedScrollEnabled={true}
                                                                showsVerticalScrollIndicator={true}
                                                            >
                                                                {filteredStateList.length > 0 ? (
                                                                    filteredStateList.map((v, index) => (
                                                                        <TouchableOpacity
                                                                            key={index}
                                                                            style={[styles.option, selectedState === v.label
                                                                                && { backgroundColor: "#E6F0FF" }]}
                                                                            onPress={() => {
                                                                                setSelectedState(v.label);
                                                                                setStateQuery("");
                                                                                setStateOpen(false);
                                                                            }}
                                                                        >
                                                                            {console.log(v)}
                                                                            <Text style={styles.optionText}>{v.label}</Text>
                                                                        </TouchableOpacity>
                                                                    ))
                                                                ) : (
                                                                    <Text style={styles.noResult}>No state found</Text>
                                                                )}

                                                                
                                                                {selectedState && (
                                                                    <TouchableOpacity
                                                                        style={{ padding: 12, alignItems: "center" }}
                                                                        onPress={() => {
                                                                            setSelectedState("");
                                                                            setStateQuery("");
                                                                            setStateOpen(false);
                                                                        }}
                                                                    >
                                                                        <Text style={{ color: "red", fontFamily: "Gilroy-Semibold" }}>
                                                                            Clear selection
                                                                        </Text>
                                                                    </TouchableOpacity>
                                                                )}
                                                            </ScrollView>
                                                        </View>
                                                    </>
                                                )}

                                            </View>








                                        </View>


                                        <View style={styles.btnRow}>
                                            <TouchableOpacity
                                                style={styles.secondaryBtn}
                                                onPress={() => setStep(1)}
                                            >
                                                <Text style={styles.secondaryText}>Previous</Text>
                                            </TouchableOpacity>

                                            <TouchableOpacity
                                                style={[
                                                    styles.primaryBtn,
                                                    !isAddressValid && styles.primaryBtnDisabled
                                                ]}
                                                disabled={!isAddressValid || isSubmitClicked}
                                                onPress={handleCreateTenant}
                                            >

                                                <Text
                                                    style={[styles.primaryText,]}
                                                >
                                                    Create Tenant
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    </ScrollView>
                                </SafeAreaView>
                            </>
                        )} */}
                    </ScrollView>
                </KeyboardAvoidingView>

                <ImagePickerSheet
                    visible={showProfileSheet}
                    onClose={() => setShowProfileSheet(false)}
                    title="Change Profile Picture"
                    options={[
                        {
                            label: "Take Picture",
                            icon: require("../../Assets/Images/CameraIcon.png"),
                            showArrow: true,
                            onPress: openCamera,
                        },
                        {
                            label: "Select from Gallery",
                            icon: require("../../Assets/Images/GalleryIcon.png"),
                            showArrow: true,
                            onPress: openGallery,
                        },
                        {
                            label: "Remove Picture",
                            icon: require("../../Assets/Images/DeleteIcon.png"),
                            showArrow: false,
                            onPress: () => console.log("remove"),
                        },
                    ]}
                />

                {showCalendar && (
                    <View style={styles.sheetOverlay}>
                        <TouchableWithoutFeedback onPress={() => setShowCalendar(false)}>
                            <View style={{ flex: 1 }} />
                        </TouchableWithoutFeedback>

                        <View style={[styles.datePickerBox]}>
                            <Calendar
                                renderArrow={(direction) => (
                                    <Text style={{ fontSize: 22, color: "#111827", fontWeight: "bold" }}>
                                        {direction === "left" ? "‹" : "›"}
                                    </Text>
                                )}
                                markingType="custom"
                                markedDates={markedDates}
                                current={
                                    walkinDate
                                        ? dayjs(walkinDate).format("YYYY-MM-DD")
                                        : dayjs().format("YYYY-MM-DD")
                                }
                                maxDate={dayjs().format("YYYY-MM-DD")}
                                disableMonthChange={false}
                                hideExtraDays={false}

                                onDayPress={(day) => {
                                    if (isDateDisabled(day.dateString)) return;
                                    handleDateChange(day.dateString);
                                    setShowCalendar(false);
                                }}
                                theme={{
                                    todayTextColor: "#2563EB",
                                    selectedDayBackgroundColor: "#2563EB",
                                    selectedDayTextColor: "#FFFFFF",
                                    textDisabledColor: "#9CA3AF",
                                    arrowColor: "#111827",
                                }}
                            />

                        </View>
                    </View>
                )}
            </SafeAreaView>


            <LeavePageScreen
                visible={showLeavePageScreen}
                onClose={() => setShowLeavePageScreen(false)}
                discardClose={() => {
                    setShowLeavePageScreen(false);

                    setTimeout(() => {
                        navigation.goBack();
                    }, 300);
                }}
            />
        </>
    );
}




const styles = StyleSheet.create({
    // container: {
    //     flex: 1,
    //     backgroundColor: "#fff",
    //     paddingHorizontal: 16,
    //     paddingTop: 50,
    //     paddingBottom: 10
    // },
    container: {
        flex: 1,
        backgroundColor: "#fff",
        paddingTop: 50,

    },
    container1: {
        flex: 1,
        backgroundColor: "#fff",
        paddingTop: 50,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 10,
        marginBottom: 15,
        paddingHorizontal: 16,
    },
    backIcon: {
        width: 20,
        height: 20,
        marginRight: 10,
    },
    headerTitle: {
        fontSize: 17,
        fontFamily: "Gilroy-Semibold",
        color: "#111827",
    },
    stepContainer: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginVertical: 15,
        paddingHorizontal: 16,
        backgroundColor: "#F4F8FF",
        padding: 13,
        borderRadius: 15
    },

    stepItem: {
        flexDirection: "row",
        alignItems: "center",
    },
    pickerWrapper: {
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 8,
        marginBottom: 12,
        overflow: "hidden",
    },

    picker: {
        height: 50,
        color: "#111827",
    },

    stepLine: {
        flex: 1,
        height: 1,
        backgroundColor: "#E5E7EB",
        marginHorizontal: 10,
    },
    stepCircle: {
        width: 26,
        height: 26,
        borderRadius: 13,
        borderWidth: 1,
        borderColor: "#2D6CDF",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 6,
    },
    stepNumber: {
        fontSize: 13,
        color: "#2D6CDF",
        fontFamily: "Gilroy-Semibold"
    },
    stepLabel: {
        fontSize: 13,
        color: "#6B7280",

    },
    profileSection: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 15,
        marginBottom: 25,
    },

    profileWrapper: {
        width: 75,
        height: 75,
        borderRadius: 75 / 2,
        position: "relative",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 20,
    },

    profileImage: {
        width: "100%",
        height: "100%",
        borderRadius: 75 / 2,
    },

    editIconWrapper: {
        position: "absolute",
        alignSelf: "center",
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: "center",
        alignItems: "center",
        shadowColor: "#000",
        shadowOpacity: 0.12,
        shadowRadius: 3,
        elevation: 3,
        opacity: 6

    },

    editIcon: {
        width: 24,
        height: 24,

    },

    profileTitle: {
        fontSize: 16,
        fontFamily: "Gilroy-Semibold",
        color: "#111827",
    },
    profileSub: {
        fontSize: 12,
        color: "#6B7280",
        lineHeight: 16,
        width: 220,
        marginTop: 4,
        fontFamily: "Gilroy-Regular"
    },
    form: {
        marginBottom: 10,
    },
    label: {
        fontSize: 14,
        color: "#111827",
        marginBottom: 6,
        marginTop: 4,
        fontFamily: "Gilroy-Medium"
    },

    input: {
        borderWidth: 1,
        borderColor: "#D9D9D9",
        borderRadius: 8,
        paddingHorizontal: 12,
        height: 50,
        fontSize: 14,
        backgroundColor: "#fff",
        marginBottom: 12,
        fontFamily: "Gilroy-Regular"
    },

    // mobileWrapper: {
    //     flexDirection: "row",
    //     alignItems: "center",
    //     borderWidth: 1,
    //     borderColor: "#D9D9D9",
    //     borderRadius: 8,
    //     height: 50,
    //     marginBottom: 2,
    // },
    mobileWrapper: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#D9D9D9",
        borderRadius: 8,
        height: 50,
        marginBottom: 2,
        backgroundColor: "#FFFFFF",

        shadowColor: "#000000",
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.06,
        shadowRadius: 2,
        elevation: 1,
    },

    mobileInput: {
        flex: 1,
        height: "100%",
        fontSize: 15,
        color: "#24242B",
        paddingHorizontal: 10,
        fontFamily: "Gilroy-Medium",
    },

    countryDropdown: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        borderRightWidth: 1,
        borderRightColor: "#E5E7EB",
        height: "100%",
    },

    countryCodeText: {
        fontSize: 14,
        fontFamily: "Gilroy-Medium",
        color: "#111",
        marginRight: 4,
    },

    countryArrow: {
        width: 14,
        height: 14,
        tintColor: "#6B7280",
    },

    countryDropdownMenu: {
        position: "absolute",
        top: 52,
        left: 0,
        width: 180,
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 10,
        elevation: 10,
        zIndex: 9999,
        maxHeight: 200,
    },

    countryOption: {
        paddingVertical: 12,
        paddingHorizontal: 12,
    },

    countryOptionText: {
        fontSize: 14,
        color: "#111",
    },


    countryCode: {
        fontSize: 14,
        color: "#111",
        marginRight: 10,
        fontFamily: "Gilroy-Medium",
    },

    // mobileInput: {
    //     flex: 1,
    //     fontSize: 14,
    //     color: "#111",
    // },

    btnRow: {
        flexDirection: "row",
        justifyContent: "flex-end",   // ← centers the buttons
        alignItems: "center",
        marginTop: 20,
        marginBottom: 40,
    },


    primaryBtn: {
        borderWidth: 1,
        borderColor: "#1E45E1",
        paddingVertical: 12,
        paddingHorizontal: 28,
        borderRadius: 8,
        backgroundColor: "#fff",
        marginRight: 10
    },

    primaryText: {
        color: "#2D6CDF",
        fontSize: 15,
        fontFamily: "Gilroy-Semibold"
    },

    secondaryBtn: {
        backgroundColor: "#1E45E1",
        paddingVertical: 12,
        paddingHorizontal: 28,
        borderRadius: 8,
        marginLeft: 12,
    },

    secondaryText: {
        color: "#fff",
        fontSize: 15,
        fontFamily: "Gilroy-Semibold"
    },
    secondaryBtnDisabled: {
        backgroundColor: "#A5B4FC",
    },

    secondaryTextDisabled: {
        color: "#E0E7FF",
    },


    primaryBtnDisabled: {
        borderColor: "#A5B4FC",
        backgroundColor: "transparent",
    },

    primaryTextDisabled: {
        color: "#A5B4FC",
    },
    // dateBox: {
    //     height: 48,
    //     borderWidth: 1,
    //     borderColor: "#D9D9D9",
    //     borderRadius: 8,
    //     paddingHorizontal: 12,
    //     flexDirection: "row",
    //     justifyContent: "space-between",
    //     alignItems: "center",
    // },
    dateBox: {
        height: 50,
        borderWidth: 1,
        borderColor: "#D9D9D9",
        borderRadius: 8,
        paddingHorizontal: 16,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        backgroundColor: "#FFFFFF",

        shadowColor: "#000000",
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.06,
        shadowRadius: 2,
        elevation: 1,
    },
    placeholder: {
        color: "#555555",
        fontSize: 15,
        fontFamily: "Gilroy-Medium",
    },
    // placeholder: { color: "#555" },







    dropdownInput: {
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 14,
        marginBottom: 12,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    dropdownText: {
        fontSize: 14,
        color: "#111827",
    },

    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.2)",
        justifyContent: "center",
        padding: 20,
    },

    modalBox: {
        backgroundColor: "#fff",
        borderRadius: 12,
        padding: 20,
        maxHeight: "70%",
    },

    modalItem: {
        paddingVertical: 12,
        borderBottomColor: "#E5E7EB",
        borderBottomWidth: 1,
    },

    modalItemText: {
        fontSize: 16,
        color: "#111",
    },

    modalCancel: {
        paddingVertical: 12,
        alignItems: "center",
    },


    select: {
        height: 48,
        borderWidth: 1,
        borderColor: "#e1e1e1",
        borderRadius: 12,
        paddingHorizontal: 12,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    dropdownMenu: {
        // position: "absolute",

        borderWidth: 1,
        borderColor: "#ddd",
        borderRadius: 12,
        zIndex: 1000,
        marginTop: 6,
        maxHeight: 250,
        backgroundColor: "#fff",

    },


    // dropdownMenu: {
    //     position: "absolute",
    //     top: 50,
    //     left: 0,
    //     right: 0,
    //     backgroundColor: "#fff",
    //     borderWidth: 1,
    //     borderColor: "#ddd",
    //     borderRadius: 12,
    //     zIndex: 999,
    //     elevation: 10,
    // },

    option: {
        paddingVertical: 12,
        paddingHorizontal: 14,
    },

    optionText: {
        fontSize: 15,
        color: "#000",
    },
    arrow: { width: 18, height: 18, tintColor: "#777" },
    // dropdownMenu: {
    //     position: "absolute",
    //     top: 50,
    //     left: 0,
    //     right: 0,
    //     backgroundColor: "#fff",
    //     borderWidth: 1,
    //     borderColor: "#ddd",
    //     borderRadius: 12,
    //     zIndex: 9999,   // 🔥 increase zIndex
    //     elevation: 10,
    //     maxHeight: 250, // 🔥 ensure scroll works
    // }



    selectedOption: {
        backgroundColor: "#1E45E1",
    },
    selectedOptionText: {
        color: "#fff",
        fontFamily: "Gilroy-Semibold"
    },
    searchInput: {
        height: 45,
        borderBottomWidth: 1,
        borderColor: "#E5E7EB",
        paddingHorizontal: 12,
        fontSize: 14,
        color: "#111827",
    },

    arrowIcon: {
        position: "absolute",
        right: 12,
        top: 14,
        width: 18,
        height: 18,
        tintColor: "#777",
    },

    noResult: {
        padding: 12,
        textAlign: "center",
        color: "#6B7280",
    },
    arrowTouch: {
        position: "absolute",
        right: 12,
        top: 12,
        width: 30,
        height: 30,
        justifyContent: "center",
        alignItems: "center",
    },

    arrowIconImg: {
        width: 18,
        height: 18,
        tintColor: "#777",
    },
    dropdownOverlay: {
        position: "absolute",
        top: -1000,
        left: -1000,
        right: -1000,
        bottom: -1000,
        backgroundColor: "transparent",
        zIndex: 999,
    },
    datePickerBox: {
        position: "absolute",
        top: "30%",
        left: "10%",
        width: "80%",
        backgroundColor: "#fff",
        borderRadius: 20,
        padding: 10,
        elevation: 10,
        alignSelf: "center",
        // position: "absolute",
        // alignSelf: "center",
        // top: "30%",
        // backgroundColor: "#fff",
        // elevation: 5,
        //  width: "80%",
        // borderRadius: 20,


    },
    sheetOverlay: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0,0,0,0.2)",
    },




});
