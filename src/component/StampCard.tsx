import React from 'react';
import { View, Text } from 'react-native';
import { Award, Circle } from 'lucide-react-native';

export default function StampCard({ count = 0 }) {
  const stamps = [1, 2, 3, 4, 5];

  return (
    <View className="bg-white p-6 rounded-[32px] shadow-sm border border-islandTeal/20 my-4">
      <View className="flex-row justify-between items-center mb-4">
        <View>
          <Text className="text-islandTeal font-suki-bold text-xs uppercase tracking-widest">Suki Stamp Card</Text>
          <Text className="text-gray-400 text-[10px] font-inter">5 stamps = 1 Special Reward!</Text>
        </View>
        <Award size={20} color="#FFB000" />
      </View>

      <View className="flex-row justify-between items-center px-2">
        {stamps.map((s) => (
          <View key={s} className="items-center">
            <View 
              className={`w-10 h-10 rounded-full items-center justify-center border-2 
              ${count >= s ? 'bg-islandTeal border-islandTeal shadow-md' : 'bg-gray-50 border-gray-200'}`}
            >
              {count >= s ? (
                <Text className="text-white font-suki-bold text-xs">✓</Text>
              ) : (
                <Text className="text-gray-300 font-suki-bold text-xs">{s}</Text>
              )}
            </View>
          </View>
        ))}
      </View>
      
      {count >= 5 && (
        <View className="mt-4 bg-goldenMango/20 p-2 rounded-xl border border-goldenMango/30 items-center">
          <Text className="text-goldenMango font-suki-bold text-[10px] uppercase">🎉 Reward Unlocked! Claim on next order.</Text>
        </View>
      )}
    </View>
  );
}