import React, { useEffect } from 'react';
import { View, StyleSheet, Pressable, Platform } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import Animated, { 
    useSharedValue, 
    useAnimatedStyle, 
    withSpring 
} from 'react-native-reanimated';

interface ButtonOption {
    value: string;
    label: string;
}

interface MacOSSegmentedControlProps {
    value: string;
    onValueChange: (value: string) => void;
    buttons: ButtonOption[];
    width?: number;
}

export const MacOSSegmentedControl = ({ value, onValueChange, buttons, width = 180 }: MacOSSegmentedControlProps) => {
    const theme = useTheme();
    const selectedIndex = buttons.findIndex((b) => b.value === value);
    const translateX = useSharedValue(selectedIndex);

    useEffect(() => {
        translateX.value = withSpring(selectedIndex, { damping: 20, stiffness: 150 });
    }, [selectedIndex]);

    const animatedStyle = useAnimatedStyle(() => {
        const segmentWidth = 100 / buttons.length;
        return {
            left: `${translateX.value * segmentWidth}%`,
            width: `${segmentWidth}%`,
        };
    });

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.surfaceVariant, width }]}>
            <Animated.View style={[styles.indicator, animatedStyle, { backgroundColor: theme.colors.surface }]} />
            {buttons.map((button) => {
                const isSelected = value === button.value;
                return (
                    <Pressable
                        key={button.value}
                        style={styles.button}
                        onPress={() => onValueChange(button.value)}
                    >
                        <Text 
                            style={[
                                styles.text, 
                                isSelected ? { fontWeight: '700', color: theme.colors.primary } : { color: theme.colors.onSurfaceVariant }
                            ]}
                        >
                            {button.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        height: 32,
        borderRadius: 8,
        padding: 2,
        position: 'relative',
    },
    indicator: {
        position: 'absolute',
        top: 2,
        bottom: 2,
        borderRadius: 6,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.1,
                shadowRadius: 2,
            },
            android: {
                elevation: 1,
            },
            web: {
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            },
        }),
    },
    button: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1,
    },
    text: {
        fontSize: 12,
    },
});