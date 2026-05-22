import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database';
import { SignupInput, LoginInput } from '../dtos/auth.dto';
import { ConflictError, AuthenticationError } from '../utils/errors';
import { CONFIG } from '../config/constants';
import { User } from '@prisma/client';

export interface AuthResponse {
  user: Omit<User, 'password_hash'>;
  token: string;
}

/**
 * Signs a standard JWT with user details
 */
const generateToken = (user: User): string => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    CONFIG.JWT.SECRET,
    {
      expiresIn: CONFIG.JWT.EXPIRES_IN as any,
    }
  );
};

/**
 * Registers a new user
 */
export const signupUser = async (input: SignupInput): Promise<AuthResponse> => {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
  });

  if (existingUser) {
    throw new ConflictError('A user with this email address already exists');
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(input.password, salt);

  const newUser = await prisma.user.create({
    data: {
      email: input.email.toLowerCase(),
      password_hash: passwordHash,
      role: input.role,
    },
  });

  // Remove password_hash from the returned response
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password_hash, ...userResponse } = newUser;
  const token = generateToken(newUser);

  return {
    user: userResponse,
    token,
  };
};

/**
 * Logs in an existing user
 */
export const loginUser = async (input: LoginInput): Promise<AuthResponse> => {
  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
  });

  if (!user) {
    throw new AuthenticationError('Invalid email or password credentials');
  }

  const isMatch = await bcrypt.compare(input.password, user.password_hash);
  if (!isMatch) {
    throw new AuthenticationError('Invalid email or password credentials');
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password_hash, ...userResponse } = user;
  const token = generateToken(user);

  return {
    user: userResponse,
    token,
  };
};
