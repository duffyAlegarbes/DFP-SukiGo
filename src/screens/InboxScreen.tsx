import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, SafeAreaView, ScrollView, ActivityIndicator } from 'react-native';
import { ChevronLeft, MessageCircle, ChevronRight, User, Store as StoreIcon } from 'lucide-react-native';
import { db, auth } from '../config/firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { useAppStore } from '../store/useAppStore';

export default function InboxScreen({ navigation }: any) {
  const { activeRole } = useAppStore(); // Get current role (buyer or seller)
  const [chats, setChats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;

    // --- ROLE-BASED QUERY ---
    // If I'm a seller: Look for chats where I am the sellerId
    // If I'm a buyer: Look for chats where I am the buyerId
    const roleField = activeRole === 'seller' ? 'sellerId' : 'buyerId';
    
    const q = query(
      collection(db, 'chats'),
      where(roleField, '==', auth.currentUser.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setChats(chatList);
      setLoading(false);
    }, (error) => {
      console.log("Inbox Query Error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [activeRole]); // Re-run when user switches roles

  return (
    <SafeAreaView className="flex-1 bg-sukiLight">
      {/* Header */}
      <View className="px-6 py-4 bg-white border-b border-gray-100 flex-row items-center">
         <MessageCircle size={24} color="#008B8B" />
         <Text className="text-xl font-suki-bold text-sukiDark ml-3">
           {activeRole === 'seller' ? "Suki Messages" : "My Conversations"}
         </Text>
      </View>

      <ScrollView className="flex-1 px-6 pt-4" showsVerticalScrollIndicator={false}>
        {loading ? (
          <ActivityIndicator color="#008B8B" className="mt-10" />
        ) : chats.length === 0 ? (
          <View className="items-center justify-center mt-20">
            <MessageCircle size={60} color="#CBD5E0" />
            <Text className="text-gray-400 font-suki-reg mt-4 text-center px-10">
              No messages yet. {activeRole === 'buyer' ? "Start a chat with a suki!" : "Wait for customers to message you."}
            </Text>
          </View>
        ) : (
          chats.map((chat) => {
            // Determine display name and unread count based on current role
            const displayName = activeRole === 'seller' ? chat.buyerName : chat.storeName;
            const unreadCount = activeRole === 'seller' ? (chat.unreadCountSeller || 0) : (chat.unreadCountBuyer || 0);
            const hasUnread = unreadCount > 0;

            return (
              <TouchableOpacity 
                key={chat.id}
                onPress={() => navigation.navigate('Chat', { 
                  storeName: chat.storeName, 
                  storeId: chat.sellerId,
                  buyerId: chat.buyerId,
                  buyerName: chat.buyerName,
                })}
                className={`p-5 rounded-[30px] mb-3 flex-row items-center border ${
                    hasUnread ? 'bg-islandTeal/5 border-islandTeal/20' : 'bg-white border-gray-100'
                }`}
              >
                <View className={`p-3 rounded-full ${hasUnread ? 'bg-islandTeal' : 'bg-gray-100'}`}>
                   {activeRole === 'seller' 
                     ? <User size={24} color={hasUnread ? "white" : "#A0AEC0"} />
                     : <StoreIcon size={24} color={hasUnread ? "white" : "#A0AEC0"} />
                   }
                </View>

                <View className="ml-4 flex-1">
                  <Text className={`text-lg ${hasUnread ? 'font-suki-bold text-sukiDark' : 'font-suki-reg text-gray-500'}`}>
                    {displayName}
                  </Text>
                  <Text className={`text-sm ${hasUnread ? 'font-suki-bold text-islandTeal' : 'font-suki-reg text-gray-400'}`} numberOfLines={1}>
                    {chat.lastMessage}
                  </Text>
                </View>

                {hasUnread && (
                  <View className="bg-islandTeal w-6 h-6 rounded-full items-center justify-center">
                    <Text className="text-white text-[10px] font-suki-bold">{unreadCount}</Text>
                  </View>
                )}
                {!hasUnread && <ChevronRight size={18} color="#CBD5E0" />}
              </TouchableOpacity>
            );
          })
        )}
        <View className="h-10" />
      </ScrollView>
    </SafeAreaView>
  );
}