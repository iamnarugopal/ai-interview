import { createSelector, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store/store";
import { CommonReducerProps } from "@/types/common";

const initialState: CommonReducerProps = {
  isFormDirty: false,
  // videoDeviceId: null,
  // audioDeviceId: null,
  videoDeviceId:
    "c1764299c6cdf60914df34c9e975dc83537373532235977e1e4703e973f64edb",
  audioDeviceId:
    "2c2fa9305b0d76d5d67c16cfc3082c37e90e28a3f30b9ba4fe0cc82bb7a00d08",
};

export const commonSlice = createSlice({
  name: "common",
  initialState,
  reducers: {
    handleFormDirty: (state, action) => {
      state.isFormDirty = action.payload;
    },
    setDevices: (state, action) => {
      state.videoDeviceId = action.payload.videoDeviceId;
      state.audioDeviceId = action.payload.audioDeviceId;
    },
    resetDevices: (state) => {
      state.videoDeviceId = null;
      state.audioDeviceId = null;
    },
  },
});

const selectCommon = (state: RootState) => state.common;

export const { handleFormDirty, resetDevices, setDevices } =
  commonSlice.actions;

export const isFormDirty = createSelector(
  [selectCommon],
  (common) => common.isFormDirty,
);

export const selectedDevices = createSelector([selectCommon], (common) => ({
  videoDeviceId: common.videoDeviceId,
  audioDeviceId: common.audioDeviceId,
}));

export default commonSlice.reducer;
