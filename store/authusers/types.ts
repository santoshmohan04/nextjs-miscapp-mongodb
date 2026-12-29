export type AuthUser = {
  _id: string;
  role: "admin" | "user";
  name: string;
  email: string;
  profilepic?: string;
  avatarKey?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type AuthUserInput = Pick<AuthUser, "name" | "email" | "profilepic" | "avatarKey"> & {
  password?: string;
};
