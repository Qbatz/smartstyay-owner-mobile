import React, { useEffect, useRef } from "react";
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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ErrorMessage from "../../ErrorMessagr/Errormessagestyle";


const SCREEN_HEIGHT = Dimensions.get("window").height;

export default function FilterBottomSheet({
  visible,
  title,
  options = [],
  selectedValues = [],
  setSelectedValues,
  onApply,
  onReset,
  onClose,
  isSingleSelect = false
}) {

  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  const [error, setError] = React.useState("");
 
  const [hidden, setHidden] = React.useState(false);
  const closingRef = useRef(false);
  const openStartedRef = useRef(false);

 
  const [prevVisible, setPrevVisible] = React.useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setHidden(false);
      setError("");
    }
  }

  // Dim fades with the sheet position: full at 0, gone once the sheet is off-screen.
  // Fixed range (memoized) so it never changes while animating.
  const overlayOpacity = React.useMemo(
    () =>
      translateY.interpolate({
        inputRange: [0, SCREEN_HEIGHT * 0.4],
        outputRange: [1, 0],
        extrapolate: "clamp",
      }),
    [translateY]
  );

  const openSheet = () => {
    Animated.timing(translateY, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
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

  const panResponder = React.useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 5,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          // finish any running open animation so the drag starts from rest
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

      
      const fallback = setTimeout(startOpen, 150);

      const backHandler = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          closeSheet();
          return true;
        }
      );

      return () => {
        clearTimeout(fallback);
        backHandler.remove();
      };
    }
  }, [visible]);

  if (!visible) return null;

  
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
        <TouchableOpacity
          style={{ flex: 1 }}
          activeOpacity={1}
          onPress={closeSheet}
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.sheet,
          {
            transform: [{ translateY }],
            paddingBottom: 20 + insets.bottom
          }
        ]}
      >
        <View {...panResponder.panHandlers} style={styles.dragArea}>
          <View style={styles.dragIndicator} />

          <Text style={styles.title}>{title}</Text>
        </View>

        <ScrollView style={{ maxHeight: SCREEN_HEIGHT * 0.5 }}>
          {options.map((item) => {
            const checked = selectedValues.includes(item.value);
            return (
              <TouchableOpacity
                key={item.value}
                style={styles.row}
                // onPress={() => {
                //   if (checked) {
                //     setSelectedValues(
                //       selectedValues.filter(v => v !== item.value)
                //     );
                //   } else {
                //     setSelectedValues([...selectedValues, item.value]);
                //   }
                // }}
                onPress={() => {
                  setError("");
                  if (isSingleSelect) {
                    setSelectedValues([item.value]);
                  } else {
                    const exists = selectedValues.includes(item.value);
                    if (exists) {
                      setSelectedValues(
                        selectedValues.filter((v) => v !== item.value)
                      );
                    } else {
                      setSelectedValues([...selectedValues, item.value]);
                    }
                  }
                }}
              >
                <Text style={styles.label}>{item.label}</Text>
                <View style={[styles.radio, checked && styles.radioActive]} />
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        {/* 
        {error !== "" && (
  <Text style={styles.errorText}>
    {error}
  </Text>
)} */}

        {error ? (
          <ErrorMessage message={error} type="error" />
        ) : null}

        <View style={styles.buttons}>
          <TouchableOpacity
            style={[
              styles.resetBtn,
              (!selectedValues || selectedValues.length === 0) && styles.resetDisabled
            ]}
            disabled={!selectedValues || selectedValues.length === 0}
            onPress={onReset}
          >
            <Text style={{ color: "#1D4ED8",fontSize:14,fontFamily:'Gilroy-Medium'}}>Reset</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.applyBtn}
            onPress={() => {
              if (!selectedValues || selectedValues.length === 0) {
                setError("Please select at least one option");
                return;
              }

              setError("");
              onApply();
            }}
          >
            <Text style={{ color: "#fff",fontSize:14,fontFamily:'Gilroy-Medium' }}>
              Apply</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = {
  overlay: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0,0,0,0.4)",
  },

  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 0,
    maxHeight: "80%",
  },
  dragArea: {
    paddingTop: 20,
  },
  dragIndicator: {
    width: 40,
    height: 5,
    backgroundColor: "#ccc",
    borderRadius: 3,
    alignSelf: "center",
    marginBottom: 15,
  },

  title: {
    fontSize: 18,
    fontFamily: "Gilroy-Bold",
    marginBottom: 15,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 14,
  },

  label: {
    fontSize: 16,
    fontFamily:"Gilroy-Medium"
  },

  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#ccc",
  },

  radioActive: {
    backgroundColor: "#1D4ED8",
    borderColor: "#1D4ED8",
  },

  buttons: {
    flexDirection: "row",
    marginTop: 20,
  },

  resetBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#EEF2FF",
    marginRight: 10,
    alignItems: "center",
  },

  applyBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#1D4ED8",
    alignItems: "center",
  },
  errorText: {
    color: "#DC2626",
    fontSize: 13,
    marginTop: 10,
    marginBottom: 5
  },

  resetDisabled: {
    backgroundColor: "#E5E7EB"
  },
};