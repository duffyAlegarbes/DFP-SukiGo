import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, SafeAreaView } from 'react-native';
import { ChevronLeft, Send, ShoppingCart, PackageCheck, Sparkles } from 'lucide-react-native';
import { useAppStore } from '../store/useAppStore';
import { db, auth } from '../config/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, setDoc, updateDoc, increment  } from 'firebase/firestore';
import { getSmartReplies } from '../config/gemini';

export default function ChatScreen({ route, navigation }: any) {
  const { storeName, storeId, buyerId, buyerName } = route.params; 
  const { user, activeRole } = useAppStore();
  const isSellerMode = activeRole === 'seller';
  
  const [message, setMessage] = useState('');
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const scrollViewRef = useRef<any>(null);

  // AI and Inventory States
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [sellerInventory, setSellerInventory] = useState<any[]>([]);
  const [showPicker, setShowPicker] = useState(false);

  // 1. Listen for messages
  useEffect(() => {
    const chatId = isSellerMode ? `${buyerId}_${auth.currentUser?.uid}` : `${auth.currentUser?.uid}_${storeId}`;
    const q = query(collection(db, 'chats', chatId, 'messages'), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setChatMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const clearUnread = async () => {
      const chatRef = doc(db, 'chats', chatId);
        await updateDoc(chatRef, {
          [isSellerMode ? 'unreadCountSeller' : 'unreadCountBuyer']: 0
      });
    };
    clearUnread();
    const resetUnread = async () => {
      const chatRef = doc(db, 'chats', chatId);
      await updateDoc(chatRef, {
        [isSellerMode ? 'unreadCountSeller' : 'unreadCountBuyer']: 0
      });
    };
    resetUnread();
    return () => unsubscribe();
  }, []);

  // 2. Fetch Seller's real inventory (only if user is seller)
  useEffect(() => {
    if (isSellerMode && auth.currentUser) {
      const q = query(collection(db, 'users', auth.currentUser.uid, 'products'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setSellerInventory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
      return () => unsubscribe();
    }
  }, [isSellerMode]);

  // // 3. AI Reply Logic
  // useEffect(() => {
  //   const lastMsg = chatMessages[chatMessages.length - 1];
  //   if (lastMsg && lastMsg.senderId !== auth.currentUser?.uid && lastMsg.type === 'text') {
  //     (async () => {
  //       const replies = await getSmartReplies(lastMsg.text);
  //       setSuggestions(replies);
  //     })();
  //   } else {
  //     setSuggestions([]);
  //   }
  // }, [chatMessages]);

  const sendMessage = async (text: string, type = 'text') => {
    if (!text.trim()) return;
    const chatId = isSellerMode ? `${buyerId}_${auth.currentUser?.uid}` : `${auth.currentUser?.uid}_${storeId}`;

    // 1. Send the message
    await addDoc(collection(db, 'chats', chatId, 'messages'), {
      text,
      senderId: auth.currentUser?.uid,
      senderName: user?.name,
      type,
      createdAt: serverTimestamp(),
    });

    // 2. Update Chat Summary & Increment OTHER person's unread count
    await setDoc(doc(db, 'chats', chatId), {
      lastMessage: text,
      buyerName: isSellerMode ? buyerName : user?.name,
      storeName: isSellerMode ? user?.storeName : storeName,
      buyerId: isSellerMode ? buyerId : auth.currentUser?.uid,
      sellerId: isSellerMode ? auth.currentUser?.uid : storeId,
      updatedAt: serverTimestamp(),
      // Logic: If I am seller, increment buyer's unread. If I am buyer, increment seller's.
      [isSellerMode ? 'unreadCountBuyer' : 'unreadCountSeller']: increment(1) 
    }, { merge: true });

    setMessage('');
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1">
        
        {/* Header */}
        <View className="flex-row items-center px-6 py-4 border-b border-gray-100">
          <TouchableOpacity onPress={() => navigation.goBack()}><ChevronLeft size={24} color="#2D3748" /></TouchableOpacity>
          <View className="ml-4">
            <Text className="text-lg font-suki-bold text-sukiDark">{isSellerMode ? buyerName : storeName}</Text>
            <Text className="text-xs text-green-500 font-inter">Active Now</Text>
          </View>
        </View>

        {/* Chat Bubbles */}
        <ScrollView 
          className="flex-1 px-6 pt-4" ref={scrollViewRef}
          onContentSizeChange={() => scrollViewRef.current.scrollToEnd({ animated: true })}
        >
          {chatMessages.map((msg) => (
            <View key={msg.id} className={`mb-4 max-w-[80%] ${msg.senderId === auth.currentUser?.uid ? 'self-end' : 'self-start'}`}>
              {msg.type === 'notification' ? (
                <View className="w-full items-center my-4">
                  <View className="bg-gray-100 px-4 py-2 rounded-full border border-gray-200">
                      <Text className="text-[10px] font-suki-bold text-gray-500 italic">
                        {msg.text}
                      </Text>
                  </View>
                </View>
              ) : (
                <View className={`p-4 rounded-2xl ${msg.senderId === auth.currentUser?.uid ? 'bg-islandTeal rounded-tr-none' : 'bg-gray-100 rounded-tl-none'}`}>
                  <Text className={`${msg.senderId === auth.currentUser?.uid ? 'text-white' : 'text-sukiDark'} font-inter`}>{msg.text}</Text>
                </View>
              )}
            </View>
          ))}
        </ScrollView>

        {/* PRODUCT PICKER FOR SELLER */}
        {showPicker && (
          <View className="px-6 py-4 bg-gray-50 border-t border-gray-100">
            <Text className="text-[10px] font-suki-bold text-gray-400 uppercase mb-3 tracking-widest">Select Item to Send</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {sellerInventory.map(item => (
                <TouchableOpacity 
                  key={item.id}
                  onPress={() => sendMessage(`${item.name} - ₱${item.price}.00`, 'order')}
                  className="bg-white p-4 rounded-3xl mr-3 border border-gray-200 shadow-sm items-center"
                >
                  <Text className="font-suki-bold text-sukiDark">{item.name}</Text>
                  <Text className="text-goldenMango font-suki-bold text-xs mt-1">₱{item.price}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* AI SUGGESTION CHIPS */}
        {suggestions.length > 0 && (
            <View className="px-6 pb-2">
                <View className="flex-row items-center mb-2"><Sparkles size={12} color="#008B8B" /><Text className="text-[10px] font-suki-bold text-islandTeal ml-1 uppercase">Suggestions</Text></View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
                    {suggestions.map((suggestion, index) => (
                        <TouchableOpacity key={index} onPress={() => sendMessage(suggestion)} className="bg-islandTeal/10 border border-islandTeal/20 px-4 py-2 rounded-full mr-2">
                            <Text className="text-islandTeal font-inter text-xs">{suggestion}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>
        )}

        {/* Input Bar */}
        <View className="p-6 border-t border-gray-100 flex-row items-center space-x-3">
          {isSellerMode && (
            <TouchableOpacity onPress={() => setShowPicker(!showPicker)} className={`p-3 rounded-full ${showPicker ? 'bg-goldenMango' : 'bg-goldenMango/10'}`}>
              <ShoppingCart size={24} color={showPicker ? "white" : "#FFB000"} />
            </TouchableOpacity>
          )}
          <View className="flex-1 bg-gray-100 rounded-full px-4 py-3 flex-row items-center">
            <TextInput placeholder="Write a message..." className="flex-1 font-inter text-sukiDark" value={message} onChangeText={setMessage} multiline />
          </View>
          <TouchableOpacity onPress={() => sendMessage(message)} className="bg-islandTeal p-3 rounded-full"><Send size={20} color="white" /></TouchableOpacity>
        </View>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}