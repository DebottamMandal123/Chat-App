/* eslint-disable @typescript-eslint/no-explicit-any */
import api from "@/lib/api"
import { connectSocket, disconnectSocket } from "@/lib/socket"
import { toast } from "sonner"
import { create } from "zustand"

interface SignupUserData {
    fullName: string,
    email: string,
    phoneNumber?: string,
    password: string,
    confirmPassword: string
}

interface LoginUserData {
    email: string,
    password: string
}

interface AuthUser {
    _id: string,
    email: string,
    phoneNumber: string,
    fullName: string,
    profilePic: string,
    createdAt: string,
    updatedAt: string
}

interface AuthStore {
    authUser: AuthUser | null,
    isSigningUp: boolean,
    isLoggingIn: boolean,
    isLoggingOut: boolean,
    isUpdatingProfile: boolean,
    isCheckingAuth: boolean,
    checkAuth: () => Promise<void>,
    signup: (userData: SignupUserData) => Promise<AuthUser>
    login: (userData: LoginUserData) => Promise<AuthUser>
    logout: () => Promise<void>
    updateProfile: (userData: FormData) => Promise<void>
}

export const useAuthStore = create<AuthStore>((set) => ({
    authUser: null,
    isSigningUp: false,
    isLoggingIn: false,
    isLoggingOut: false,
    isUpdatingProfile: false,
    isCheckingAuth: true,
    checkAuth: async () => {
        try {
            const res = await api.get("/auth/check")
            set({ authUser: res.data })
            connectSocket()
        }
        catch(err) {
            set({ authUser: null })
            console.error("Error in checkAuth ", err);
        }
        finally{
            set({ isCheckingAuth: false })
        }
    },
    signup: async (userData: SignupUserData) => {
        set({ isSigningUp: true })
        try {
            const res = await api.post("/auth/signup", userData)
            
            console.log("Sign up successful ", res.data);
            set({ authUser: res.data })
            connectSocket()
            toast("Account created successfully")
            return res.data
        }
        catch(err: any) {
            console.error("Error in signing up ", err);
            const errorMessage = err?.response?.data?.message || "Something went wrong. Please try again.";
            toast(errorMessage)
            throw err
        }
        finally {
            set({ isSigningUp: false })
        }
    },
    login: async (userData: LoginUserData) => {
        set({ isLoggingIn: true })
        try {
            const res = await api.post("/auth/login", userData)
            
            console.log("Log in successful ", res.data);
            set({ authUser: res.data })
            connectSocket()
            toast("Logged in successfully")
            return res.data
        }
        catch(err: any) {
            console.error("Error in logging in ", err);
            const errorMessage = err?.response?.data?.message || "Something went wrong. Please try again.";
            toast(errorMessage)
            throw err
        }
        finally {
            set({ isLoggingIn: false })
        }
    },
    logout: async () => {
        set({ isLoggingOut: true })
        try {
            await api.post("/auth/logout")
            disconnectSocket()
            set({ authUser: null })
            toast("User logged out successfully");
        }
        catch(err: any) {
            console.error("Error in logging out ", err);
            const errorMessage = err?.response?.data?.message || "Something went wrong. Please try again.";
            toast(errorMessage)
        }
        finally {
            set({ isLoggingOut: false })
        }
    },
    updateProfile: async (profilePic: FormData) => {
        set({ isUpdatingProfile: true })
        try {
            const res = await api.put("/auth/update-profile", profilePic, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            })
            set({ authUser: res.data.updatedUser })
            toast("Profile updated successfully")
        }
        catch(err: any) {
            console.error("Error in updating profile ", err);
            const errorMessage = err?.response?.data?.message || "Something went wrong. Please try again.";
            toast(errorMessage)
        }
        finally {
            set({ isUpdatingProfile: false })
        }
    }
}))
