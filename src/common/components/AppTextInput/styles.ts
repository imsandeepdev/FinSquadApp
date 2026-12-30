import { StyleSheet } from "react-native";
import { appSize, responsiveSize } from "../../res";
import { ThemeColorType } from "../../res/colors/theme.types";


export const getStyles = (AppColor: ThemeColorType) =>

StyleSheet.create({
  topView: {
    marginTop: responsiveSize(12),
  },
  mainView: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppColor.cardColor,
    minHeight: responsiveSize(48),
    borderRadius: responsiveSize(10),
    borderWidth: 1,
    borderColor: AppColor.borderInput,
    overflow: 'hidden',
  },
  focused: {
    borderWidth: 1.5,
  },
  locked: {
    backgroundColor: AppColor.surface3,
    borderColor: AppColor.borderColor,
  },
  multiline: {
    alignItems: 'flex-start',
    minHeight: responsiveSize(96),
  },
  multilineInput: {
    minHeight: responsiveSize(92),
    textAlignVertical: 'top',
    paddingTop: responsiveSize(12),
  },
  prefix: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingHorizontal: responsiveSize(12),
    backgroundColor: AppColor.surface2,
    borderRightWidth: 1,
    borderRightColor: AppColor.borderColor,
  },
  prefixText: {
    fontSize: appSize.font_Regular,
    fontWeight: '500',
    color: AppColor.textMuted,
  },
  suffix: {
    fontSize: appSize.font_Small,
    color: AppColor.textMuted,
    marginRight: responsiveSize(10),
  },
  showTitle_MainView: {
    backgroundColor: AppColor.surface3,
    minHeight: responsiveSize(48),
    borderRadius: responsiveSize(10),
    justifyContent: 'center',
  },
  showTitle_bodyView: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  showTitle_flexView: {
    flex: 1,
    justifyContent:"center",
  },
  showTitleText: {
    fontSize: appSize.font_Medium,
    color: AppColor.primaryText,
    marginHorizontal: responsiveSize(12),
  },
  leftIconView: {
    width: responsiveSize(40),
    alignItems: 'center',
  },
  flexView: {
    flex: 1,
  },
  textInput: {
    minHeight: responsiveSize(48),
    paddingVertical: 0,
    fontSize: appSize.font_Regular,
    fontWeight: '400',
    color: AppColor.primaryText,
    marginHorizontal: responsiveSize(12),
  },
  headerTitle: {
    fontSize: appSize.font_Medium,
    fontWeight: '500',
    color: AppColor.primaryLightText,
    marginBottom: responsiveSize(6),
  },
  required: {
    color: AppColor.appColor,
    fontWeight: '700',
  },
  optional: {
    color: AppColor.textSubtle,
    fontSize: appSize.font_Small,
    fontWeight: '400',
  },
  rightButton: {
    paddingHorizontal: responsiveSize(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperText: {
    marginTop: responsiveSize(4),
    fontSize: responsiveSize(12.5),
  },
  errorText: {
    marginTop: responsiveSize(4),
    color: AppColor.tone.danger.fg,
    fontSize: responsiveSize(12.5),
  },
});
