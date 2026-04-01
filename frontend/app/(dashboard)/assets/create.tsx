import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { Text, TextInput, Button, useTheme, Menu, Divider, Portal, Modal, Surface } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { Topbar } from '../../../components/Topbar';
import { assetService } from '../../../services/assetService';
import { AssetCategory, AssetStatus, AssetCondition, AssetType } from '../../../types/assets';
import { ScreenContainer } from '../../../components/ScreenContainer';

export default function CreateAssetScreen() {
    const router = useRouter();
    const theme = useTheme();
    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState<AssetCategory[]>([]);
    const [loadingCategories, setLoadingCategories] = useState(true);

    // Form State
    const [name, setName] = useState('');
    const [assetTag, setAssetTag] = useState('');
    const [categoryId, setCategoryId] = useState<number | null>(null);
    const [brand, setBrand] = useState('');
    const [model, setModel] = useState('');
    const [serialNumber, setSerialNumber] = useState('');
    const [acquisitionCost, setAcquisitionCost] = useState('');
    const [condition, setCondition] = useState<AssetCondition>(AssetCondition.NUEVO);
    const [status, setStatus] = useState<AssetStatus>(AssetStatus.DISPONIBLE);
    const [notes, setNotes] = useState('');

    // Menu states
    const [categoryMenuVisible, setCategoryMenuVisible] = useState(false);
    const [conditionMenuVisible, setConditionMenuVisible] = useState(false);
    const [statusMenuVisible, setStatusMenuVisible] = useState(false);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const data = await assetService.getCategories();
                setCategories(data);
            } catch (error) {
                console.error('Error fetching categories:', error);
                Alert.alert('Error', 'No se pudieron cargar las categorías');
            } finally {
                setLoadingCategories(false);
            }
        };
        fetchCategories();
    }, []);

    const handleSubmit = async () => {
        if (!name || !categoryId) {
            Alert.alert('Error', 'Por favor complete los campos obligatorios (Nombre y Categoría)');
            return;
        }

        setLoading(true);
        try {
            await assetService.createAsset({
                name,
                asset_tag: assetTag || undefined,
                category_id: categoryId,
                brand,
                model,
                serial_number: serialNumber,
                acquisition_cost: acquisitionCost ? parseFloat(acquisitionCost) : 0,
                condition,
                status,
                notes
            });
            Alert.alert('Éxito', 'Activo creado correctamente', [
                { text: 'OK', onPress: () => router.back() }
            ]);
        } catch (error) {
            console.error('Error creating asset:', error);
            Alert.alert('Error', 'No se pudo crear el activo');
        } finally {
            setLoading(false);
        }
    };

    const selectedCategory = categories.find(c => c.id === categoryId);

    return (
        <View style={styles.container}>
            <Topbar title="Registrar Nuevo Activo" onBack={() => router.back()} />
            
            <ScreenContainer>
                <ScrollView contentContainerStyle={styles.content}>
                    <Surface style={styles.formCard} elevation={1}>
                        <Text style={styles.sectionTitle}>Información del Activo</Text>
                        
                        <TextInput
                            label="Nombre del Activo *"
                            value={name}
                            onChangeText={setName}
                            mode="outlined"
                            style={styles.input}
                        />

                        <TextInput
                            label="Etiqueta / Tag (Opcional)"
                            value={assetTag}
                            onChangeText={setAssetTag}
                            mode="outlined"
                            style={styles.input}
                            placeholder="Ej: ACT-001"
                        />

                        <View style={styles.menuContainer}>
                            <Menu
                                visible={categoryMenuVisible}
                                onDismiss={() => setCategoryMenuVisible(false)}
                                anchor={
                                    <Button 
                                        mode="outlined" 
                                        onPress={() => setCategoryMenuVisible(true)}
                                        style={styles.menuButton}
                                        loading={loadingCategories}
                                    >
                                        {selectedCategory ? selectedCategory.name : "Seleccionar Categoría *"}
                                    </Button>
                                }
                            >
                                {categories.map(cat => (
                                    <Menu.Item 
                                        key={cat.id} 
                                        onPress={() => {
                                            setCategoryId(cat.id);
                                            setCategoryMenuVisible(false);
                                        }} 
                                        title={cat.name} 
                                    />
                                ))}
                            </Menu>
                        </View>

                        <View style={styles.row}>
                            <TextInput
                                label="Marca"
                                value={brand}
                                onChangeText={setBrand}
                                mode="outlined"
                                style={[styles.input, { flex: 1, marginRight: 8 }]}
                            />
                            <TextInput
                                label="Modelo"
                                value={model}
                                onChangeText={setModel}
                                mode="outlined"
                                style={[styles.input, { flex: 1 }]}
                            />
                        </View>

                        <TextInput
                            label="Número de Serie"
                            value={serialNumber}
                            onChangeText={setSerialNumber}
                            mode="outlined"
                            style={styles.input}
                        />

                        <TextInput
                            label="Costo de Adquisición"
                            value={acquisitionCost}
                            onChangeText={setAcquisitionCost}
                            keyboardType="numeric"
                            mode="outlined"
                            style={styles.input}
                            left={<TextInput.Affix text="$" />}
                        />

                        <View style={styles.row}>
                            <View style={{ flex: 1, marginRight: 8 }}>
                                <Text style={styles.label}>Condición</Text>
                                <Menu
                                    visible={conditionMenuVisible}
                                    onDismiss={() => setConditionMenuVisible(false)}
                                    anchor={
                                        <Button 
                                            mode="outlined" 
                                            onPress={() => setConditionMenuVisible(true)}
                                            style={styles.menuButton}
                                        >
                                            {condition.toUpperCase()}
                                        </Button>
                                    }
                                >
                                    {Object.values(AssetCondition).map(c => (
                                        <Menu.Item 
                                            key={c} 
                                            onPress={() => {
                                                setCondition(c);
                                                setConditionMenuVisible(false);
                                            }} 
                                            title={c.toUpperCase()} 
                                        />
                                    ))}
                                </Menu>
                            </View>

                            <View style={{ flex: 1 }}>
                                <Text style={styles.label}>Estado</Text>
                                <Menu
                                    visible={statusMenuVisible}
                                    onDismiss={() => setStatusMenuVisible(false)}
                                    anchor={
                                        <Button 
                                            mode="outlined" 
                                            onPress={() => setStatusMenuVisible(true)}
                                            style={styles.menuButton}
                                        >
                                            {status.replace('_', ' ').toUpperCase()}
                                        </Button>
                                    }
                                >
                                    {Object.values(AssetStatus).map(s => (
                                        <Menu.Item 
                                            key={s} 
                                            onPress={() => {
                                                setStatus(s);
                                                setStatusMenuVisible(false);
                                            }} 
                                            title={s.replace('_', ' ').toUpperCase()} 
                                        />
                                    ))}
                                </Menu>
                            </View>
                        </View>

                        <TextInput
                            label="Notas"
                            value={notes}
                            onChangeText={setNotes}
                            mode="outlined"
                            multiline
                            numberOfLines={4}
                            style={styles.input}
                        />

                        <Button 
                            mode="contained" 
                            onPress={handleSubmit} 
                            style={styles.submitButton}
                            loading={loading}
                            disabled={loading}
                        >
                            Guardar Activo
                        </Button>
                    </Surface>
                </ScrollView>
            </ScreenContainer>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        padding: 16,
    },
    formCard: {
        padding: 20,
        borderRadius: 12,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 20,
    },
    input: {
        marginBottom: 16,
    },
    row: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    menuContainer: {
        marginBottom: 16,
    },
    menuButton: {
        justifyContent: 'center',
        height: 56,
    },
    label: {
        fontSize: 12,
        marginBottom: 4,
        marginLeft: 4,
    },
    submitButton: {
        marginTop: 20,
        paddingVertical: 8,
    },
});
