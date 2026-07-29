import { configureStore } from "@reduxjs/toolkit";
import commonReducer from "./reducers/common";
import { CommonReducerProps } from "@/types/common";
import { baseApi } from "@/services/baseRTK";

export const store = configureStore({
  reducer: {
    common: commonReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware),
  devTools: process.env.NODE_ENV !== "production",
});

export type RootState = {
  common: CommonReducerProps;
};

export type AppDispatch = typeof store.dispatch;
