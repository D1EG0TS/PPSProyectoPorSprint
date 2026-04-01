import React, { useState } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Searchbar } from 'react-native-paper';

interface PublicSearchProps {
  onSearch: (query: string) => void;
  loading?: boolean;
}

export const PublicSearch: React.FC<PublicSearchProps> = ({ onSearch, loading }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const handleChange = (query: string) => {
    setSearchQuery(query);
    onSearch(query);
  };

  return (
    <View style={styles.container}>
      <Searchbar
        placeholder="Search products..."
        onChangeText={handleChange}
        value={searchQuery}
        loading={loading}
        style={styles.searchbar}
        inputStyle={styles.input}
        iconColor="#86868B"
        placeholderTextColor="#86868B"
        elevation={0}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
  },
  searchbar: {
    backgroundColor: '#F5F5F7',
    borderRadius: 12,
    height: 44,
  },
  input: {
    fontSize: 15,
    minHeight: 0,
    color: '#1D1D1F', // Explicit dark color for visibility
  }
});