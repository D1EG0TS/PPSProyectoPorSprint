import React, { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Drawer, useTheme, Avatar, Divider, List, IconButton } from 'react-native-paper';
import { useRouter, usePathname } from 'expo-router';
import { useAuth } from '../hooks/useAuth';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SIDEBAR_ITEMS, NavigationItem } from '../config/navigation';
import { getRoleName, USER_ROLES } from '../constants/roles';

interface SidebarProps {
  onClose?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Sidebar({ onClose, collapsed = false, onToggleCollapse }: SidebarProps) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const theme = useTheme();

  const handleNavigate = (route: string) => {
    router.push(route as any);
    if (onClose) onClose();
  };

  const isActive = (route: string) => {
    if (!pathname) return false;
    return pathname === route || pathname.startsWith(route + '/');
  };

  // Helper to filter items recursively
  const filterItems = (items: NavigationItem[], user: any): NavigationItem[] => {
    return items.reduce((acc, item) => {
      const roleId = user.role_id;

      // Permission Check (solo Moderator)
      if (roleId === USER_ROLES.MODERATOR && item.allowedPermissions && item.allowedPermissions.length > 0) {
         const userPermissions = user.permissions?.map((p: any) => p.name) || [];
         const hasPermission = item.allowedPermissions.some(p => userPermissions.includes(p));
         if (!hasPermission) return acc;
      }

      // If item has children, filter them
      if (item.children) {
        const filteredChildren = filterItems(item.children, user);
        // If there are visible children, show the group
        if (filteredChildren.length > 0) {
          acc.push({ ...item, children: filteredChildren });
        }
      } 
      // If item is a leaf, check allowedRoles
      else if (item.allowedRoles.includes(roleId)) {
        acc.push(item);
      }
      return acc;
    }, [] as NavigationItem[]);
  };

  const menuItems = useMemo(() => {
    if (!user?.role_id) return [];
    return filterItems(SIDEBAR_ITEMS, user);
  }, [user]);

  // State for expanded groups
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  // Initialize expanded state based on active route
  useEffect(() => {
    const newExpanded: Record<string, boolean> = {};
    let hasUpdates = false;
    
    const checkActive = (items: NavigationItem[]) => {
      items.forEach(item => {
        if (item.children) {
           const isChildActive = item.children.some(child => child.path && isActive(child.path));
           if (isChildActive && !expandedGroups[item.label]) {
             newExpanded[item.label] = true;
             hasUpdates = true;
           }
           // Recursive check if we had deeper nesting
           checkActive(item.children);
        }
      });
    };
    
    checkActive(menuItems);
    
    if (hasUpdates) {
      setExpandedGroups(prev => ({ ...prev, ...newExpanded }));
    }
  }, [pathname, menuItems]);

  const toggleGroup = (label: string) => {
    if (collapsed && onToggleCollapse) {
      // If collapsed, expand first, then toggle
      onToggleCollapse();
      // We also need to ensure it opens
      setExpandedGroups(prev => ({ ...prev, [label]: true }));
    } else {
      setExpandedGroups(prev => ({ ...prev, [label]: !prev[label] }));
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return 'US';
    const names = name.split(' ');
    if (names.length >= 2) return (names[0][0] + names[1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  const styles = getStyles(theme);

  const renderCollapsedItem = (item: NavigationItem, index: number) => {
    const active = item.path ? isActive(item.path) : false;
    // Check if any child is active for groups
    const isGroupActive = item.children?.some(child => child.path && isActive(child.path));
    
    return (
      <TouchableOpacity
        key={index}
        style={[
          styles.collapsedItem,
          (active || isGroupActive) && { backgroundColor: theme.colors.secondaryContainer }
        ]}
        onPress={() => {
            if (item.children) {
                toggleGroup(item.label);
            } else if (item.path) {
                handleNavigate(item.path);
            }
        }}
      >
        <List.Icon icon={item.icon} color={theme.colors.onSurface} />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={[styles.header, collapsed && styles.headerCollapsed]}>
        <View style={styles.avatarWrapper}>
          <Avatar.Text 
              size={collapsed ? 36 : 44} 
              label={getInitials(user?.full_name || user?.email || 'US')} 
              style={{ backgroundColor: theme.colors.primary }}
              color={theme.colors.onPrimary}
              labelStyle={{ fontSize: collapsed ? 12 : 14, fontWeight: '700' }}
          />
          {!collapsed && <View style={styles.statusDot} />}
        </View>
        {!collapsed && (
          <View style={styles.userInfo}>
              <Text variant="labelLarge" style={[styles.username, { color: theme.colors.onSurface }]} numberOfLines={1}>
                {user?.full_name || user?.email || 'Usuario'}
              </Text>
              <Text variant="bodySmall" style={[styles.role, { color: theme.colors.onSurfaceVariant }]}>
                {getRoleName(user?.role_id)}
              </Text>
          </View>
        )}
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Drawer.Section showDivider={false} style={styles.drawerSection}>
            {menuItems.map((item, index) => {
                if (collapsed) {
                    return renderCollapsedItem(item, index);
                }

                if (item.children) {
                    const isAnyChildActive = item.children.some(child => child.path && isActive(child.path));
                    return (
                        <List.Accordion
                            key={index}
                            title={item.label}
                            left={props => <List.Icon {...props} icon={item.icon} color={isAnyChildActive ? theme.colors.primary : theme.colors.onSurfaceVariant} />}
                            expanded={expandedGroups[item.label]}
                            onPress={() => toggleGroup(item.label)}
                            style={[styles.accordion, { backgroundColor: 'transparent' }]}
                            titleStyle={[styles.accordionTitle, isAnyChildActive && { color: theme.colors.primary, fontWeight: '600' }, { color: theme.colors.onSurface }]}
                        >
                            {item.children.map((child, childIndex) => (
                                <Drawer.Item
                                    key={`${index}-${childIndex}`}
                                    label={child.label}
                                    icon={child.icon}
                                    active={child.path ? isActive(child.path) : false}
                                    onPress={() => child.path && handleNavigate(child.path)}
                                    style={styles.drawerItemChild}
                                    activeColor={theme.colors.primary}
                                />
                            ))}
                        </List.Accordion>
                    );
                } else {
                    return (
                        <Drawer.Item
                            key={index}
                            label={item.label}
                            icon={item.icon}
                            active={item.path ? isActive(item.path) : false}
                            onPress={() => item.path && handleNavigate(item.path)}
                            style={styles.drawerItem}
                            activeColor={theme.colors.primary}
                        />
                    );
                }
            })}
        </Drawer.Section>
      </ScrollView>
      
      <View style={styles.footer}>
          {collapsed ? (
              <IconButton 
                icon="logout-variant" 
                iconColor={theme.colors.onSurfaceVariant} 
                onPress={logout}
                style={styles.collapsedLogout}
                size={20}
              />
          ) : (
            <Drawer.Item
              label="Cerrar Sesión"
              icon="logout-variant"
              onPress={logout}
              style={styles.logoutItem}
              activeColor={theme.colors.error}
            />
          )}
      </View>
    </SafeAreaView>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    borderRightWidth: 1,
  },
  header: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 70,
  },
  headerCollapsed: {
    padding: 8,
    justifyContent: 'center',
    flexDirection: 'column',
  },
  avatarWrapper: {
    position: 'relative',
  },
  statusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#34C759',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  userInfo: {
    marginLeft: 10,
    flex: 1,
  },
  username: {
    fontWeight: '600',
    fontSize: 13,
  },
  role: {
    fontSize: 11,
    marginTop: -1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: 8,
  },
  drawerSection: {
    marginHorizontal: 10,
  },
  accordion: {
    backgroundColor: 'transparent',
    paddingVertical: 0,
    height: 36,
    justifyContent: 'center',
  },
  accordionTitle: {
    fontSize: 13,
    fontWeight: '500',
  },
  drawerItem: {
    borderRadius: 6,
    marginVertical: 1,
    height: 32,
    justifyContent: 'center',
  },
  drawerItemChild: {
    borderRadius: 6,
    marginVertical: 1,
    marginLeft: 12,
    height: 30,
    justifyContent: 'center',
  },
  footer: {
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  logoutItem: {
    borderRadius: 6,
    height: 32,
    justifyContent: 'center',
  },
  collapsedLogout: {
    alignSelf: 'center',
    margin: 0,
  },
  toggleContainer: {
      alignItems: 'flex-end',
      paddingRight: 10,
      paddingBottom: 10,
  },
  toggleContainerCollapsed: {
      alignItems: 'center',
      paddingRight: 0,
  },
  collapsedItem: {
      alignItems: 'center',
      paddingVertical: 8,
      justifyContent: 'center',
      borderRadius: 6,
      marginHorizontal: 6,
      marginVertical: 2,
  }
});
