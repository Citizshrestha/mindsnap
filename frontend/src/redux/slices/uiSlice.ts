import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface UIState {
  isNotificationModalOpen: boolean;
}

const initialState: UIState = {
  isNotificationModalOpen: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setNotificationModalOpen: (state, action: PayloadAction<boolean>) => {
      state.isNotificationModalOpen = action.payload;
    },
  },
});

export const { setNotificationModalOpen } = uiSlice.actions;
export default uiSlice.reducer;
