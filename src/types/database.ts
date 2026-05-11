export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "client" | "parent" | "provider" | "admin";

export type RequestStatus =
  | "new"
  | "reviewing"
  | "assigned"
  | "payment_pending"
  | "confirmed"
  | "in_progress"
  | "delivered"
  | "completed"
  | "cancelled"
  | "disputed";

export type ServiceType = "tutoring" | "project";
