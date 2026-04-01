
import React, { useState } from 'react';
import { StyleSheet, View, TouchableOpacity, Platform } from 'react-native';
import { Appbar, Avatar, Menu, Divider, useTheme, Text } from 'react-native-paper';
import { usePathname, useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { getRoleName } from '../constants/roles';

interface TopbarProps {
  title?: string;
  onMenuPress?: () => void;
  onBack?: () => void;
}

export function Topbar({ title: customTitle, onMenuPress, onBack }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const theme = useTheme();
  const { user, logout } = useAuth();
  const [menuVisible, setMenuVisible] = useState(false);

  // Generate breadcrumbs from pathname
  const getBreadcrumbs = () => {
    if (!pathname || pathname === '/' || pathname === '/(dashboard)') return 'Inicio';
    
    // Filter out empty parts and group segments (starting with '(')
    const parts = pathname.split('/')
      .filter(part => part && !part.startsWith('(') && !part.startsWith('['));
    
    return ['Inicio', ...parts.map(p => p.charAt(0).toUpperCase() + p.slice(1))].join('  /  ');
  };

  const title = customTitle || getBreadcrumbs();

  const handleLogout = async () => {
    setMenuVisible(false);
    await logout();
    router.replace('/(auth)/login');
  };

  const displayName = user?.full_name || user?.name || user?.email || 'Usuario';
  const getInitials = (name?: string) => {
    if (!name) return 'US';
    const names = name.split(' ');
    if (names.length >= 2) return (names[0][0] + names[1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  const styles = getStyles(theme);

  return (
    <Appbar.Header style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.outlineVariant }]} elevated={false}>
      {onBack ? (
        <Appbar.BackAction onPress={onBack} size={18} />
      ) : (
        onMenuPress && <Appbar.Action icon="menu" onPress={onMenuPress} size={18} />
      )}
      
      <Appbar.Content 
        title={title} 
        titleStyle={[styles.title, { color: theme.colors.onSurfaceVariant }]} 
      />

      <View style={styles.rightSection}>
        <Menu
          visible={menuVisible}
          onDismiss={() => setMenuVisible(false)}
          anchor={
            <TouchableOpacity 
              onPress={() => setMenuVisible(true)}
              style={styles.avatarWrapper}
            >
               <View style={styles.userInfo}>
                 <Text variant="labelMedium" style={[styles.userName, { color: theme.colors.onSurface }]}>
                   {displayName}
                 </Text>
                 <Text variant="bodySmall" style={[styles.userRole, { color: theme.colors.onSurfaceVariant }]}>
                   {user?.role_id ? getRoleName(user.role_id) : 'Cargando...'}
                 </Text>
               </View>
               <Avatar.Text 
                  size={32} 
                  label={getInitials(displayName)} 
                  style={{ backgroundColor: theme.colors.primary }}
                  color={theme.colors.onPrimary}
                  labelStyle={{ fontSize: 12, fontWeight: '700' }}
               />
            </TouchableOpacity>
          }
          contentStyle={[styles.menuContent, { backgroundColor: theme.colors.surface }]}
        >
          <Menu.Item 
              leadingIcon="account-outline" 
              onPress={() => setMenuVisible(false)} 
              title="Mi Perfil" 
              titleStyle={{ color: theme.colors.onSurface }}
          />
          <Menu.Item 
              leadingIcon="cog-outline" 
              onPress={() => {
                  setMenuVisible(false);
                  router.push('/(dashboard)/settings');
              }} 
              title="Configuración" 
              titleStyle={{ color: theme.colors.onSurface }}
          />
          <Divider style={{ backgroundColor: theme.colors.outlineVariant }} />
          <Menu.Item 
              leadingIcon="logout-variant" 
              onPress={handleLogout} 
              title="Cerrar Sesión" 
              titleStyle={{ color: theme.colors.error }}
          />
        </Menu>
      </View>
    </Appbar.Header>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  header: {
    height: 60,
    paddingHorizontal: 16,
    elevation: 0,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  userInfo: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    display: Platform.OS === 'web' ? 'flex' : 'none',
  },
  userName: {
    fontWeight: 'bold',
    fontSize: 12,
  },
  userRole: {
    fontSize: 10,
    opacity: 0.8,
  },
  menuContent: {
    borderRadius: 12,
    marginTop: 40,
  },
});
