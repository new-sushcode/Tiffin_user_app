import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

let isLoggingOut = false;

const API_BASE_URL = 'http://10.0.2.2/tiffin_new/public/api/';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401 && !isLoggingOut) {
      isLoggingOut = true;
      await AsyncStorage.multiRemove(['user_token', 'user_id']);
      Alert.alert(
        'Session Expired',
        'You have to relogin, session expired.',
        [{ text: 'OK', onPress: () => { isLoggingOut = false; } }],
        { cancelable: false }
      );
    }
    return Promise.reject(error);
  }
);

const getAuthHeaders = async () => {
  const token = await AsyncStorage.getItem('user_token');
  return { Authorization: `Bearer ${token}` };
};

export const welcome = async () => {
  const response = await apiClient.get('welcome');
  return response.data;
};

export const homepage = async (lat: number, lng: number, user_id: string) => {
  const response = await apiClient.get('homepage', { params: { lat, lng, user_id } });
  return response.data;
};

export const search = async (searchTerm: string, lat: number, lng: number) => {
  const response = await apiClient.get('search', { params: { search: searchTerm, lat, lng } });
  return response.data;
};

export const category = async (categoryId: string, lat: number, lng: number) => {
  const response = await apiClient.get('category', { params: { category_id: categoryId, lat, lng } });
  return response.data;
};

export const getStore = async (storeId: string) => {
  const response = await apiClient.get('getStore', { params: { store_id: storeId } });
  return response.data;
};

export const getMeal = async (storeId: string, cartNo?: string) => {
  const params: any = { store_id: storeId };
  if (cartNo) params.cart_no = cartNo;
  const response = await apiClient.get('getMeal', { params });
  return response.data;
};

export const addToCart = async (storeId: string, itemId: string, qty: number, cartNo: string, meal_type: string) => {
  const response = await apiClient.post('addToCart', { store_id: storeId, item_id: itemId, qty, cart_no: cartNo, meal_type });
  return response.data;
};

export const getCart = async (cartNo: string) => {
  const response = await apiClient.get('getCart', { params: { cart_no: cartNo } });
  return response.data;
};

export const deleteCart = async (cartId: string, cartNo: string) => {
  const response = await apiClient.get('deleteCart', { params: { cart_id: cartId, cart_no: cartNo } });
  return response.data;
};

export const signup = async (userData: object) => {
  const response = await apiClient.post('signup', userData);
  return response.data;
};

export const verifyOtp = async (userId: string, otp1: string, otp2: string, otp3: string, otp4: string) => {
  const response = await apiClient.post('verify', { otp_1: otp1, otp_2: otp2, otp_3: otp3, otp_4: otp4 }, { params: { id: userId } });
  return response.data;
};

export const resendCode = async (userId: string) => {
  const response = await apiClient.get('resendCode', { params: { id: userId } });
  return response.data;
};

export const login = async (email: string, password: string) => {
  const response = await apiClient.post('login', { email, password });
  return response.data;
};

export const forgotPassword = async (email: string) => {
  const response = await apiClient.post('forgot', { email });
  return response.data;
};

export const getAvailableCoupons = async () => {
  const response = await apiClient.get('coupons');
  return response.data;
};

export const applyCouponAPI = async (couponCode: string, cartTotal: number) => {
  const response = await apiClient.post('applyCoupon', { coupon_code: couponCode, cart_total: cartTotal });
  return response.data;
};

export const addAddress = async (userId: string, address: string, houseNo: string, landmark: string, type: string, lat: number, lng: number) => {
  const response = await apiClient.post('addAddress', { user_id: userId, address, house_no: houseNo, landmark, type, lat, lng }, { headers: await getAuthHeaders() });
  return response.data;
};

export const removeAddress = async (addressId: string) => {
  const response = await apiClient.get('removeAddress', { params: { id: addressId }, headers: await getAuthHeaders() });
  return response.data;
};

export const getSubscription = async (userId: string) => {
  const response = await apiClient.get('subscription', { params: { user_id: userId }, headers: await getAuthHeaders() });
  return response.data;
};

export const getAccount = async (userId: string) => {
  const response = await apiClient.get('account', { params: { user_id: userId }, headers: await getAuthHeaders() });
  return response.data;
};

export const subscriptionPause = async (userId: string, orderId: string) => {
  const response = await apiClient.get('subscriptionPause', { params: { user_id: userId, order_id: orderId }, headers: await getAuthHeaders() });
  return response.data;
};

export const subscriptionResume = async (userId: string, orderId: string) => {
  const response = await apiClient.get('subscriptionResume', { params: { user_id: userId, order_id: orderId }, headers: await getAuthHeaders() });
  return response.data;
};

export const subscriptionCancel = async (userId: string, orderId: string) => {
  const response = await apiClient.get('subscriptionCancel', { params: { user_id: userId, order_id: orderId }, headers: await getAuthHeaders() });
  return response.data;
};

export const placeOrder = async (orderData: object) => {
  const response = await apiClient.post('placeOrder', orderData, { headers: await getAuthHeaders() });
  return response.data;
};

export const getDelivery = async (orderId: string) => {
  const response = await apiClient.get('getDelivery', { params: { order_id: orderId }, headers: await getAuthHeaders() });
  return response.data;
};

export const skipDelivery = async (orderId: string, deliveryId: string) => {
  const response = await apiClient.get('skipDelivery', { params: { order_id: orderId, delivery_id: deliveryId }, headers: await getAuthHeaders() });
  return response.data;
};

export const getWallet = async (userId: string) => {
  const response = await apiClient.get('wallet', { params: { user_id: userId }, headers: await getAuthHeaders() });
  return response.data;
};

export const addWallet = async (userId: string, amount: number) => {
  const response = await apiClient.post('addWallet', { user_id: userId, amount }, { headers: await getAuthHeaders() });
  return response.data;
};

export const getUser = async (userId: string) => {
  const response = await apiClient.get('getUser', { params: { user_id: userId }, headers: await getAuthHeaders() });
  return response.data;
};

export const updateUser = async (userData: object) => {
  const response = await apiClient.post('updateUser', userData, { headers: await getAuthHeaders() });
  return response.data;
};

export const updatePassword = async (userId: string, password: string) => {
  const response = await apiClient.post('updatePassword', { user_id: userId, password }, { headers: await getAuthHeaders() });
  return response.data;
};

export const contact = async (contactData: object) => {
  const response = await apiClient.post('contact', contactData, { headers: await getAuthHeaders() });
  return response.data;
};

export const deleteAccount = async (userId: string, password: string) => {
  const response = await apiClient.post('deleteAccount', { user_id: userId, password }, { headers: await getAuthHeaders() });
  return response.data;
};

export const logout = async (userId: string) => {
  const response = await apiClient.get('logout', { params: { user_id: userId }, headers: await getAuthHeaders() });
  return response.data;
};

export const createPaymentIntent = async (amount: number) => {
  const response = await apiClient.post('createPaymentIntent', { amount }, { headers: await getAuthHeaders() });
  return response.data.clientSecret;
};

export const createRazorpayOrder = async (amount: number) => {
  const response = await apiClient.post('razorpay', { amount }, { headers: await getAuthHeaders() });
  return response.data;
};

export const getApiKeys = async () => {
  const response = await apiClient.get('getApiKeys');
  return response;
};

export const getPush = async () => {
  const response = await apiClient.get('getPush');
  return response;
};
