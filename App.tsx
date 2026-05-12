import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { User as UserIcon } from 'lucide-react-native';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './src/config/firebase';
import { useAppStore } from './src/store/useAppStore';

// Icons
import { ShoppingBag, Store, MessageCircle, BarChart3, Home, Package } from 'lucide-react-native';

// Screens
import SplashScreen from './src/screens/SplashScreen';
import LoginScreen from './src/screens/LoginScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import BuyerFeedScreen from './src/screens/BuyerFeedScreen';
import SellerDashboardScreen from './src/screens/SellerDashboardScreen';
import ChatScreen from './src/screens/ChatScreen';
import SellerInboxScreen from './src/screens/SellerInboxScreen';
import StoreProfileScreen from './src/screens/StoreProfileScreen';
import OrderSummaryScreen from './src/screens/OrderSummaryScreen';
import BuyerOrderScreen from './src/screens/BuyerOrderScreen';
import SalesHistoryScreen from './src/screens/SalesHistoryScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import InboxScreen from './src/screens/InboxScreen';
import { User } from 'firebase/auth';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function BuyerTabs() {
  return (
    <Tab.Navigator 
      screenOptions={{ 
        headerShown: false,
        tabBarActiveTintColor: '#008B8B', // Island Teal
        tabBarInactiveTintColor: '#A0AEC0',
        tabBarStyle: { height: 70, paddingBottom: 12, paddingTop: 12 },
        tabBarLabelStyle: { fontSize: 10, fontFamily: 'Inter_700Bold' }
      }}
    >
      <Tab.Screen 
        name="Feed" 
        component={BuyerFeedScreen} 
        options={{
          tabBarLabel: 'FEED',
          tabBarIcon: ({ color }) => <Home size={22} color={color} />,
        }}
      />
      <Tab.Screen 
        name="Inbox" 
        component={InboxScreen} 
        options={{
          tabBarLabel: 'MESSAGES',
          tabBarIcon: ({ color }) => <MessageCircle size={22} color={color} />,
        }}
      />
      <Tab.Screen 
        name="MyOrders" 
        component={BuyerOrderScreen} 
        options={{
          tabBarLabel: 'MY ORDERS',
          tabBarIcon: ({ color }) => <Package size={22} color={color} />,
        }}
      />
            <Tab.Screen 
        name="Profile" 
        component={ProfileScreen} 
        options={{
          tabBarLabel: 'ACCOUNT',
          tabBarIcon: ({ color }) => <UserIcon size={22} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

function SellerTabs() {
  return (
    <Tab.Navigator 
      screenOptions={{ 
        headerShown: false,
        tabBarActiveTintColor: '#008B8B', 
        tabBarInactiveTintColor: '#A0AEC0',
        tabBarStyle: { height: 80, paddingBottom: 20, paddingTop: 10, paddingHorizontal: 15 },
        tabBarLabelStyle: { fontSize: 10, fontFamily: 'Inter_700Bold' }
      }}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={SellerDashboardScreen} 
        options={{
          tabBarLabel: 'DASHBOARD',
          tabBarIcon: ({ color }) => <Store size={22} color={color} />,
        }}
      />
      <Tab.Screen 
        name="Inbox" 
        component={InboxScreen} 
        options={{
          tabBarLabel: 'MESSAGES',
          tabBarIcon: ({ color }) => <MessageCircle size={22} color={color} />,
        }}
      />
      <Tab.Screen 
        name="SalesHistory" 
        component={SalesHistoryScreen} 
        options={{
          tabBarLabel: 'SALES',
          tabBarIcon: ({ color }) => <BarChart3 size={22} color={color} />,
        }}
      />
            <Tab.Screen 
        name="Profile" 
        component={ProfileScreen} 
        options={{
          tabBarLabel: 'ACCOUNT',
          tabBarIcon: ({ color }) => <UserIcon size={22} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  const { user, setUser, logout, activeRole } = useAppStore();
  const [isInitializing, setIsInitializing] = React.useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser : User | null) => {
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            setUser({ uid: firebaseUser.uid, ...userDoc.data() });
          } else {
            setUser({ uid: firebaseUser.uid, needsOnboarding: true });
          }
        } catch (error) {
          console.error("Auth error:", error);
        }
      } else {
        logout();
      }
      setIsInitializing(false); 
    });

    return unsubscribe;
  }, []);

  if (isInitializing) return <SplashScreen />;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : user.needsOnboarding ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : (
          /* MAIN APP STACK */
          <>
            {activeRole === 'seller' ? (
                <Stack.Screen name="SellerHome" component={SellerTabs} />
              ) : (
                <Stack.Screen name="BuyerHome" component={BuyerTabs} />
            )}
            <Stack.Screen name="Onboarding" component={OnboardingScreen} />
            <Stack.Screen name="StoreProfile" component={StoreProfileScreen} />
            <Stack.Screen name="OrderSummary" component={OrderSummaryScreen} />
            <Stack.Screen name="Chat" component={ChatScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}