import type { FC } from 'react';
import { Tabs } from 'expo-router';
import { BottomNavigation } from 'react-native-paper';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';

const TabLayout: FC = () => {
  return (
    <Tabs
      tabBar={({ state, descriptors, emitter, navigateToTab, insets }) => (
        <BottomNavigation.Bar
          navigationState={state}
          safeAreaInsets={insets}
          onTabPress={({ route, preventDefault }) => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (event.defaultPrevented) {
              preventDefault();
            } else {
              navigateToTab(route.key);
            }
          }}
          renderIcon={({ route, focused, color }) => {
            const { options } = descriptors[route.key];
            if (options.tabBarIcon) {
              return options.tabBarIcon({ focused, color, size: 24 });
            }

            return null;
          }}
          getLabelText={({ route }) => {
            const { options } = descriptors[route.key];
            const label =
              options.tabBarLabel !== undefined
                ? options.tabBarLabel
                : options.title !== undefined
                  ? options.title
                  : route.name;

            return label as string;
          }}
        />
      )}
    >
      {/* `color as string`: renderIcon above always passes Paper's string color; @expo/vector-icons types don't accept RN 0.88's ColorValue */}
      <Tabs.Screen
        name="products"
        options={{
          title: 'Products',
          tabBarIcon: ({ focused, size, color }) => (
            <Icon
              name={focused ? 'shopping' : 'shopping-outline'}
              size={size}
              color={color as string}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="warranty-claims"
        options={{
          title: 'Warranty Claims',
          tabBarIcon: ({ focused, size, color }) => (
            <Icon
              name={focused ? 'note' : 'note-outline'}
              size={size}
              color={color as string}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="me"
        options={{
          title: 'Me',
          tabBarIcon: ({ focused, size, color }) => (
            <Icon
              name={focused ? 'account-circle' : 'account-circle-outline'}
              size={size}
              color={color as string}
            />
          ),
        }}
      />
    </Tabs>
  );
};

export default TabLayout;
