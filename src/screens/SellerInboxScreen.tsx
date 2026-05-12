import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  SafeAreaView, 
  ScrollView, 
  ActivityIndicator 
} from 'react-native'; // Removed FlatOpacity, added ActivityIndicator
import { ChevronLeft, MessageCircle, ChevronRight, User } from 'lucide-react-native';
import { db, auth } from '../config/firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';

export default function SellerInboxScreen({ navigation }: any) {
  const [chats, setChats] = useState<any[]>([]);

  useEffect(() => {
    // Look for chats where THIS user is the seller
    const q = query(
      collection(db, 'chats'),
      where('sellerId', '==', auth.currentUser?.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setChats(chatList);
    });

    return () => unsubscribe();
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-sukiLight">
      <View className="flex-row items-center px-6 py-4 border-b border-gray-100 bg-white">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={24} color="#2D3748" />
        </TouchableOpacity>
        <Text className="text-xl font-suki-bold text-sukiDark ml-4">Suki Messages</Text>
      </View>

<ScrollView className="flex-1 px-6 pt-4" showsVerticalScrollIndicator={false}>
        {chats.length === 0 ? (
          <View className="items-center justify-center mt-20">
            <MessageCircle size={60} color="#CBD5E0" />
            <Text className="text-gray-400 font-inter mt-4 text-center">
              Wala pay mensahe...{"\n"}(No messages yet)
            </Text>
          </View>
        ) : (
          chats.map((chat) => {
            // Check if THIS specific chat has unread messages for the Seller
            const hasUnread = (chat.unreadCountSeller || 0) > 0;

            return (
              <TouchableOpacity 
                key={chat.id}
                onPress={() => navigation.navigate('Chat', { 
                  storeName: chat.storeName, 
                  buyerId: chat.buyerId,
                  buyerName: chat.buyerName,
                  isSellerMode: true 
                })}
                activeOpacity={0.8}
                className={`p-5 rounded-[32px] mb-3 flex-row items-center border ${
                  hasUnread 
                    ? 'bg-islandTeal/5 border-islandTeal/20 shadow-sm' 
                    : 'bg-white border-gray-100 shadow-none'
                }`}
              >
                {/* User Avatar with Status */}
                <View className={`p-3 rounded-full ${hasUnread ? 'bg-islandTeal shadow-sm' : 'bg-gray-100'}`}>
                   <User size={24} color={hasUnread ? "white" : "#A0AEC0"} />
                </View>

                {/* Message Preview Logic */}
                <View className="ml-4 flex-1">
                  <Text 
                    className={`text-lg ${hasUnread ? 'font-suki-bold text-sukiDark' : 'font-inter text-gray-500'}`}
                  >
                    {chat.buyerName}
                  </Text>
                  <Text 
                    className={`text-sm ${hasUnread ? 'font-suki-bold text-islandTeal' : 'font-inter text-gray-400'}`} 
                    numberOfLines={1}
                  >
                    {chat.lastMessage}
                  </Text>
                </View>

                {/* RIGHT SIDE: Badge or Chevron */}
                <View className="items-end">
                  {hasUnread ? (
                    <View className="bg-islandTeal w-6 h-6 rounded-full items-center justify-center shadow-md">
                      <Text className="text-white text-[10px] font-suki-bold">
                        {chat.unreadCountSeller}
                      </Text>
                    </View>
                  ) : (
                    <ChevronRight size={20} color="#CBD5E0" />
                  )}
                  {/* Timestamp Placeholder */}
                  <Text className="text-[8px] text-gray-300 mt-1 uppercase font-inter">
                    Active
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
        <View className="h-10" />
      </ScrollView>
    </SafeAreaView>
  );
}