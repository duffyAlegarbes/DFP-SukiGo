import React from 'react';
import { View, Text, ActivityIndicator, SafeAreaView } from 'react-native';
import { Store } from 'lucide-react-native'; // Using an icon is safer for demos

export default function SplashScreen() {
  return (
    <SafeAreaView className="flex-1 bg-islandTeal justify-center items-center">
      {/* 1. FIXED LOGO CONTAINER: Added specific w-48 h-48 */}
      <View 
        style={{ width: 180, height: 180 }}
        className="bg-white/10 rounded-full items-center justify-center mb-8 border-2 border-white/20 shadow-xl"
      >
        {/* 2. Using a high-quality Icon instead of a placeholder Image */}
        <View className="bg-white p-6 rounded-3xl rotate-[-5deg] shadow-lg">
           <Store size={60} color="#008B8B" />
        </View>
        
        {/* Subtle pulse effect for the background circle */}
        <View className="absolute w-full h-full rounded-full border border-white/5 scale-[1.2]" />
      </View>

      {/* 3. BRANDING */}
      <View className="items-center">
        <Text className="text-6xl font-suki-bold text-white tracking-tighter">
          SukiGo
        </Text>
        <Text className="text-white/70 font-suki-reg text-base mt-2 uppercase tracking-[4px]">
          Cebu Local
        </Text>
      </View>

      {/* 4. LOADING INDICATOR */}
      <View className="absolute bottom-20">
        <ActivityIndicator size="large" color="#FFB000" />
        <Text className="text-white/50 font-suki-reg text-[10px] mt-4 uppercase tracking-widest text-center">
          Connecting to SukiGo...
        </Text>
      </View>
    </SafeAreaView>
  );
}