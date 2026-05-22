/* eslint-disable @typescript-eslint/no-explicit-any */
import api from "@/lib/api"
import { getSocket } from "@/lib/socket"
import type { UploadedAttachment } from "@/lib/uploads"
import { toast } from "sonner"
import { create } from "zustand"

export interface Message {
    _id: string,
    clientMessageId?: string | null,
    senderId: string,
    receiverId: string,
    text: string,
    status?: "sending" | "sent" | "failed",
    image?: string,
    attachments?: Array<{
        _id: string,
        type: string,
        url: string,
        provider: string,
        providerAssetId?: string | null,
        width?: number | null,
        height?: number | null,
        sizeBytes?: number | null,
        metadata?: unknown,
        originalName?: string | null,
        createdAt: string,
    }>,
    createdAt: string,
    updatedAt: string
}

export interface User {
    _id: string,
    email: string,
    phoneNumber: string,
    fullName: string,
    profilePic: string,
    createdAt: string,
    updatedAt: string
}

interface ChatStore {
    messages: Message[],
    users: User[],
    selectedUser: User | null,
    isUsersLoading: boolean,
    isMessagesLoading: boolean,
    isSendingMessage: boolean,
    onlineUserIds: string[],
    typingUserIds: string[],
    
    getUsers: () => Promise<void>,
    lookupContactsByPhoneNumbers: (phoneNumbers: string[]) => Promise<void>,
    getMessages: (userId: string) => Promise<Message[]>,
    sendMessages: (messageData: { text?: string, attachments?: UploadedAttachment[] }) => Promise<void>,
    subscribeToSocketEvents: () => void,
    unsubscribeFromSocketEvents: () => void,
    startTyping: (receiverId: string) => void,
    stopTyping: (receiverId: string) => void,
    setSelectedUser: (user: User | null) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
    messages: [],
    users: [],
    selectedUser: null,
    isUsersLoading: false,
    isMessagesLoading: false,
    isSendingMessage: false,
    onlineUserIds: [],
    typingUserIds: [],

    getUsers: async () => {
        set({ isUsersLoading: true })
        try {
            const res = await api.get("/user/users");
            console.log("users: ", res.data)
            set({ users: res.data });
        }
        catch(err: any) {
            console.error("Error in fetching users ", err);
            const errorMessage = err?.response?.data?.message || "Something went wrong. Please try again.";
            toast(errorMessage)
        }
        finally {
            set({ isUsersLoading: false })
        }
    },

    lookupContactsByPhoneNumbers: async (phoneNumbers) => {
        set({ isUsersLoading: true })
        try {
            const res = await api.post("/user/contacts/lookup", { phoneNumbers });
            set({ users: res.data });
            toast(`${res.data.length} contact${res.data.length === 1 ? "" : "s"} found on MessageHub`)
        }
        catch(err: any) {
            console.error("Error in looking up contacts ", err);
            const errorMessage = err?.response?.data?.message || "Something went wrong. Please try again.";
            toast(errorMessage)
        }
        finally {
            set({ isUsersLoading: false })
        }
    },

    getMessages: async (userId: string) => {
        set({ isMessagesLoading: true })
        try {
            const res = await api.get(`/message/${userId}`);
            set({ messages: res.data })
            return res.data
        }
        catch(err: any) {
            console.error("Error in fetching messages ", err);
            const errorMessage = err?.response?.data?.message || "Something went wrong. Please try again.";
            toast(errorMessage)
        }
        finally {
            set({ isMessagesLoading: false })
        }
    },

    sendMessages: async (messageData) => {
        set({ isSendingMessage: true })
        const selectedUser = useChatStore.getState().selectedUser;
        const clientMessageId = crypto.randomUUID();
        const now = new Date().toISOString();

        try {
            if (!selectedUser) {
                throw new Error("No chat selected");
            }

            const pendingMessage: Message = {
                _id: clientMessageId,
                clientMessageId,
                senderId: "me",
                receiverId: selectedUser._id,
                text: messageData.text ?? "",
                status: "sending",
                attachments: messageData.attachments?.map((attachment) => ({
                    _id: `${clientMessageId}-${attachment.providerAssetId}`,
                    type: attachment.type,
                    url: attachment.url,
                    provider: attachment.provider,
                    providerAssetId: attachment.providerAssetId,
                    width: attachment.width,
                    height: attachment.height,
                    sizeBytes: attachment.sizeBytes,
                    originalName: attachment.originalName,
                    metadata: {
                        originalName: attachment.originalName,
                    },
                    createdAt: now,
                })),
                createdAt: now,
                updatedAt: now,
            };

            set((state) => ({ messages: [...state.messages, pendingMessage] }));

            const socket = getSocket();

            if (!socket) {
                throw new Error("Realtime connection is not available");
            }

            const response = await socket.timeout(8000).emitWithAck("message:send", {
                receiverId: selectedUser._id,
                text: messageData.text,
                clientMessageId,
                attachments: messageData.attachments,
            });

            if (!response?.ok) {
                throw new Error(response?.error || "Message failed");
            }

            set((state) => ({
                messages: state.messages.map((message) =>
                    message.clientMessageId === clientMessageId
                        ? { ...response.message, status: "sent" }
                        : message,
                ),
            }));
        }
        catch(err: any) {
            console.error("Error in sending message ", err);
            const errorMessage = err?.response?.data?.message || "Something went wrong. Please try again.";
            toast(errorMessage)
            set((state) => ({
                messages: state.messages.map((message) =>
                    message.clientMessageId === clientMessageId
                        ? { ...message, status: "failed" }
                        : message,
                ),
            }));
        }
        finally {
            set({ isSendingMessage: false })
        }
    },
    subscribeToSocketEvents: () => {
        const socket = getSocket();

        if (!socket) return;

        socket.off("presence:online-users");
        socket.off("message:new");
        socket.off("typing:start");
        socket.off("typing:stop");

        socket.on("presence:online-users", (onlineUserIds: string[]) => {
            set({ onlineUserIds });
        });

        socket.on("message:new", (message: Message) => {
            const selectedUser = useChatStore.getState().selectedUser;

            if (!selectedUser || message.senderId !== selectedUser._id) {
                return;
            }

            set((state) => ({ messages: [...state.messages, message] }));
        });

        socket.on("typing:start", ({ senderId }: { senderId: string }) => {
            set((state) => ({
                typingUserIds: state.typingUserIds.includes(senderId)
                    ? state.typingUserIds
                    : [...state.typingUserIds, senderId],
            }));
        });

        socket.on("typing:stop", ({ senderId }: { senderId: string }) => {
            set((state) => ({
                typingUserIds: state.typingUserIds.filter((id) => id !== senderId),
            }));
        });
    },
    unsubscribeFromSocketEvents: () => {
        const socket = getSocket();

        if (!socket) return;

        socket.off("presence:online-users");
        socket.off("message:new");
        socket.off("typing:start");
        socket.off("typing:stop");
    },
    startTyping: (receiverId: string) => {
        getSocket()?.emit("typing:start", { receiverId });
    },
    stopTyping: (receiverId: string) => {
        getSocket()?.emit("typing:stop", { receiverId });
    },
    setSelectedUser: (user: User | null) => {
        set({ selectedUser: user });
    },
}))
