import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, Platform } from 'react-native';
import { TextInput, HelperText, TextInputProps } from 'react-native-paper';
import { Control, Controller, FieldValues, Path, RegisterOptions } from 'react-hook-form';
import { Layout } from '../constants/Layout';

interface InputProps<T extends FieldValues> extends Omit<TextInputProps, 'theme' | 'error'> {
  name?: Path<T>;
  control?: Control<T>;
  rules?: RegisterOptions<T, Path<T>>;
  label?: string;
  error?: string;
  helperText?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

export function Input<T extends FieldValues>({
  name,
  control,
  rules,
  label,
  error: propError,
  helperText,
  containerStyle,
  ...props
}: InputProps<T>) {
  const [isPasswordVisible, setIsPasswordVisible] = React.useState(false);
  const isPassword = props.secureTextEntry;

  const rightIcon = isPassword ? (
    <TextInput.Icon
      icon={isPasswordVisible ? "eye-off" : "eye"}
      onPress={() => setIsPasswordVisible(!isPasswordVisible)}
      forceTextInputFocus={false}
      testID="password-toggle"
    />
  ) : props.right;

  const secureTextEntry = isPassword ? !isPasswordVisible : props.secureTextEntry;

  // If control and name are provided, use React Hook Form Controller
  if (control && name) {
    return (
      <View style={[styles.container, containerStyle]}>
        <Controller
          control={control}
          name={name}
          rules={rules}
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => {
            const errorMessage = propError || error?.message;
            return (
              <>
                <TextInput
                  label={label}
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  mode="outlined"
                  error={!!errorMessage}
                  {...props}
                  secureTextEntry={secureTextEntry}
                  right={rightIcon}
                  // On web, if the browser autofills, we need to ensure the label floats
                  // If there's a value, the label will float. If not, we can force it if focused.
                  placeholder={props.placeholder || (label && Platform.OS === 'web' ? ' ' : undefined)}
                />
                <HelperText type="error" visible={!!errorMessage}>
                  {errorMessage}
                </HelperText>
                {helperText && !errorMessage && (
                  <HelperText type="info" visible={true}>
                    {helperText}
                  </HelperText>
                )}
              </>
            );
          }}
        />
      </View>
    );
  }

  // Otherwise, use standard TextInput
  return (
    <View style={[styles.container, containerStyle]}>
      <TextInput
        label={label}
        mode="outlined"
        error={!!propError}
        {...props}
        secureTextEntry={secureTextEntry}
        right={rightIcon}
        placeholder={props.placeholder || (label && Platform.OS === 'web' ? ' ' : undefined)}
      />
      <HelperText type="error" visible={!!propError}>
        {propError}
      </HelperText>
      {helperText && !propError && (
        <HelperText type="info" visible={true}>
          {helperText}
        </HelperText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Layout.spacing.sm,
    width: '100%',
  },
});
