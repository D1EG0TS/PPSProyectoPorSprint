import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Text, Button, FAB, Chip, useTheme, Searchbar, IconButton } from 'react-native-paper';
import { useRouter, useFocusEffect } from 'expo-router';
import { ScreenContainer } from '../../../../components/ScreenContainer';
import { Table } from '../../../../components/Table';
import vehicleService, { Vehicle, VehicleStatus } from '../../../../services/vehicleService';
import { usePermission } from '../../../../hooks/usePermission';
import { AccessDenied } from '../../../../components/AccessDenied';
import { Layout } from '../../../../constants/Layout';
import { Colors } from '../../../../constants/Colors';

const VehicleListScreen = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();
  const theme = useTheme();
  const { hasPermission } = usePermission();

  const fetchVehicles = async () => {
    setLoading(true);
    try {
      const data = await vehicleService.getAll();
      setVehicles(data);
    } catch (error) {
      console.error('Error fetching vehicles:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (hasPermission('vehicles:view')) {
        fetchVehicles();
      }
    }, [hasPermission])
  );

  if (!hasPermission('vehicles:view')) {
    return <AccessDenied />;
  }

  const getStatusInfo = (status: VehicleStatus) => {
    switch (status) {
      case VehicleStatus.AVAILABLE:
        return { color: '#10B981', bg: '#ECFDF5', label: 'Disponible' };
      case VehicleStatus.ASSIGNED:
        return { color: '#3B82F6', bg: '#DBEAFE', label: 'Asignado' };
      case VehicleStatus.MAINTENANCE:
        return { color: '#F59E0B', bg: '#FEF3C7', label: 'Mantenimiento' };
      case VehicleStatus.REPAIR:
        return { color: '#EF4444', bg: '#FEE2E2', label: 'Reparación' };
      case VehicleStatus.INACTIVE:
        return { color: '#6B7280', bg: '#F3F4F6', label: 'Inactivo' };
      default:
        return { color: '#6B7280', bg: '#F3F4F6', label: status };
    }
  };

  const getInsuranceInfo = (dateStr: string | null) => {
    if (!dateStr) return { color: '#6B7280', bg: '#F3F4F6', label: 'N/A', icon: 'alert-circle-outline' };
    
    const expDate = new Date(dateStr);
    const now = new Date();
    const diffTime = expDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return { color: '#EF4444', bg: '#FEE2E2', label: dateStr, icon: 'alert-circle' };
    if (diffDays < 30) return { color: '#F59E0B', bg: '#FEF3C7', label: dateStr, icon: 'clock-outline' };
    
    return { color: '#10B981', bg: '#ECFDF5', label: dateStr, icon: 'check-decagram-outline' };
  };

  const filteredVehicles = vehicles.filter(v => 
    v.vin.toLowerCase().includes(searchQuery.toLowerCase()) || 
    v.license_plate.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.model.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const columns = [
    { 
        key: 'license_plate', 
        label: 'Placa', 
        width: 120,
        renderCell: (item: Vehicle) => (
          <View style={styles.plateContainer}>
            <Text variant="labelLarge" style={styles.plateText}>{item.license_plate}</Text>
          </View>
        )
    },
    { 
        key: 'model', 
        label: 'Vehículo', 
        width: 250,
        renderCell: (item: Vehicle) => (
          <View>
            <Text variant="bodyMedium" style={{ fontWeight: '600' }}>{item.brand} {item.model}</Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{item.year} • {item.vin.substring(0, 8)}...</Text>
          </View>
        )
    },
    { 
        key: 'status', 
        label: 'Estado', 
        width: 140,
        renderCell: (item: Vehicle) => {
          const info = getStatusInfo(item.status);
          return (
            <View style={[styles.badge, { backgroundColor: info.bg }]}>
              <View style={[styles.dot, { backgroundColor: info.color }]} />
              <Text variant="labelSmall" style={{ color: info.color, fontWeight: 'bold' }}>
                {info.label.toUpperCase()}
              </Text>
            </View>
          );
        }
    },
    { 
        key: 'insurance', 
        label: 'Seguro', 
        width: 160,
        renderCell: (item: Vehicle) => {
          const info = getInsuranceInfo(item.insurance_expiration);
          return (
            <View style={[styles.badge, { backgroundColor: info.bg, paddingLeft: 8 }]}>
              <Chip 
                icon={info.icon} 
                textStyle={{ color: info.color, fontSize: 11, marginLeft: -4 }} 
                style={{ backgroundColor: 'transparent', height: 24 }}
              >
                {info.label}
              </Chip>
            </View>
          );
        }
    },
    { 
        key: 'actions', 
        label: 'Acciones', 
        width: 120,
        renderCell: (item: Vehicle) => (
          <View style={styles.actionButtons}>
            <IconButton
              icon="eye-outline"
              size={20}
              onPress={() => router.push(`/admin/vehicles/${item.id}`)}
              containerColor={theme.colors.surfaceVariant}
              iconColor={theme.colors.primary}
            />
            <IconButton
              icon="pencil-outline"
              size={20}
              onPress={() => router.push(`/admin/vehicles/${item.id}/edit`)}
              containerColor={theme.colors.surfaceVariant}
              iconColor={theme.colors.secondary}
            />
          </View>
        )
    }
  ];

  return (
    <ScreenContainer scrollable={false} withPadding={false}>
      <View style={styles.headerContainer}>
        <View style={styles.searchWrapper}>
          <Searchbar
            placeholder="Buscar por placa, marca, modelo o VIN..."
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchBar}
            inputStyle={styles.searchInput}
            iconColor={theme.colors.primary}
          />
        </View>
        <View style={styles.headerActions}>
            <Button 
                mode="elevated" 
                icon="calendar-month" 
                onPress={() => router.push('/(dashboard)/admin/vehicles/calendar')}
                style={styles.actionButton}
                labelStyle={styles.buttonLabel}
            >
                Calendario
            </Button>
            <Button 
                mode="contained" 
                icon="chart-box-outline" 
                onPress={() => router.push('/(dashboard)/admin/vehicles/dashboard')}
                style={[styles.actionButton, { backgroundColor: theme.colors.primary }]}
                labelStyle={[styles.buttonLabel, { color: theme.colors.onPrimary }]}
            >
                Estadísticas
            </Button>
        </View>
      </View>
      
      <View style={styles.tableContainer}>
        <Table
          columns={columns}
          data={filteredVehicles}
          keyExtractor={(item: Vehicle) => item.id.toString()}
          loading={loading}
          emptyMessage="No se encontraron vehículos"
        />
      </View>

      <FAB
        icon="plus"
        label="Nuevo Vehículo"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        color={theme.colors.onPrimary}
        onPress={() => router.push('/(dashboard)/admin/vehicles/create')}
        visible={hasPermission('vehicles:manage')}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    padding: Layout.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: Layout.spacing.md,
    flexWrap: 'wrap',
  },
  searchWrapper: {
    flex: 1,
    minWidth: 300,
  },
  headerActions: {
      flexDirection: 'row',
      gap: Layout.spacing.sm,
  },
  searchBar: {
    elevation: 0,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    height: 48,
  },
  searchInput: {
    fontSize: 14,
    minHeight: 0,
  },
  actionButton: {
    borderRadius: 8,
  },
  buttonLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  tableContainer: {
    flex: 1,
    padding: Layout.spacing.md,
    backgroundColor: '#F9FAFB',
  },
  plateContainer: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignSelf: 'flex-start',
  },
  plateText: {
    fontWeight: '700',
    letterSpacing: 0.5,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 4,
  },
  fab: {
    position: 'absolute',
    margin: 24,
    right: 0,
    bottom: 0,
    borderRadius: 16,
    elevation: 4,
  },
});

export default VehicleListScreen;
