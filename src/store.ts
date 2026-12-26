import { configureStore } from "@reduxjs/toolkit";
import { wpApi } from "@/lib/api";

export const store = configureStore({
  reducer: {
    [wpApi.reducerPath]: wpApi.reducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      wpApi.middleware
    )
});
