import { wpQuery } from "./wp";
import {
  CREATE_POST,
  UPDATE_POST,
  DELETE_POST,
  CreatePostInput,
  UpdatePostInput
} from "./mutations";
import logger from "@/lib/logger";
// Функция для создания нового поста
export async function createPost(
  input: CreatePostInput,
  authToken?: string
) {
  try {
    const response = await wpQuery(
      CREATE_POST,
      { input },
      authToken
    );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (response as any).createPost
      ?.post;
  } catch (error) {
    logger.error(
      error,
      "Ошибка при создании поста:"
    );
    throw error;
  }
}

// Функция для обновления поста
export async function updatePost(
  id: string,
  input: UpdatePostInput,
  authToken?: string
) {
  try {
    const response = await wpQuery(
      UPDATE_POST,
      { id, input },
      authToken
    );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (response as any).updatePost
      ?.post;
  } catch (error) {
    logger.error(
      error,
      "Ошибка при обновлении поста:"
    );
    throw error;
  }
}

// Функция для удаления поста
export async function deletePost(
  id: string,
  authToken?: string
) {
  try {
    const response = await wpQuery(
      DELETE_POST,
      { id },
      authToken
    );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (response as any).deletePost
      ?.deletedId;
  } catch (error) {
    logger.error(
      error,
      "Ошибка при удалении поста:"
    );
    throw error;
  }
}

// Пример использования
export const exampleCreatePost =
  async () => {
    const newPost = await createPost({
      title: "Новая статья",
      content:
        "<p>Содержимое статьи</p>",
      status: "PUBLISH",
      categories: ["lifehacks"] // slug категории
    });

    return newPost;
  };
