import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, SafeAreaView, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { auth } from '../config/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { LogIn, UserPlus, Mail, Lock, Store } from 'lucide-react-native';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Palihug kumpirmaha ang imong email ug password.");
      return;
    }
    
    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
        // App.tsx logic will handle the redirect
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
        // App.tsx logic will handle the redirect to Onboarding
      }
    } catch (error: any) {
      console.log("Full Firebase Error:", error); 
      Alert.alert("Ops!", error.message); 
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-islandTeal">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1">
        <ScrollView contentContainerStyle={{flexGrow: 1}} showsVerticalScrollIndicator={false}>
          
          {/* Top Branding Section */}
          <View className="items-center justify-center py-12">
            <View className="bg-white/20 p-5 rounded-full border-2 border-white/30">
              <Store size={50} color="white" />
            </View>
            <Text className="text-white text-5xl font-suki-bold tracking-tighter mt-4">SukiGo</Text>
            <Text className="text-white/80 font-inter text-base italic">Atong local, atong garbo.</Text>
          </View>

          {/* Form Card */}
          <View className="flex-1 bg-sukiLight rounded-t-[40px] px-8 pt-10 pb-12 shadow-2xl">
            <Text className="text-3xl font-suki-bold text-sukiDark mb-2">
              {isLogin ? "Welcome Back!" : "Hala, Kuyog Ta!"}
            </Text>
            <Text className="text-gray-500 font-inter mb-8">
              {isLogin ? "Sign in to connect with your suki." : "Join the neighborhood marketplace today."}
            </Text>

            {/* Input Fields */}
            <View className="space-y-4 mb-8">
              <View className="flex-row items-center bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                <Mail size={20} color="#008B8B" />
                <TextInput 
                  placeholder="Email Address" 
                  className="flex-1 ml-3 font-inter" 
                  value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address"
                />
              </View>

              <View className="flex-row items-center bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                <Lock size={20} color="#008B8B" />
                <TextInput 
                  placeholder="Password" 
                  secureTextEntry
                  className="flex-1 ml-3 font-inter" 
                  value={password} onChangeText={setPassword}
                />
              </View>
            </View>

            {/* Main Action Button */}
            <TouchableOpacity 
              onPress={handleAuth}
              disabled={loading}
              activeOpacity={0.8}
              className={`p-5 rounded-2xl flex-row items-center justify-center shadow-lg ${isLogin ? 'bg-islandTeal' : 'bg-goldenMango'}`}
            >
              {isLogin ? <LogIn size={20} color="white" /> : <UserPlus size={20} color="white" />}
              <Text className="text-white font-suki-bold text-lg ml-3">
                {loading ? "Nag-loading..." : (isLogin ? "Sign In" : "Create Account")}
              </Text>
            </TouchableOpacity>

            {/* Switch Mode Button */}
            <TouchableOpacity 
              onPress={() => setIsLogin(!isLogin)} 
              className="mt-8 items-center"
            >
              <Text className="text-gray-400 font-inter">
                {isLogin ? "New to SukiGo? " : "Already have an account? "}
                <Text className="text-islandTeal font-suki-bold underline">
                  {isLogin ? "Register here" : "Login here"}
                </Text>
              </Text>
            </TouchableOpacity>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}