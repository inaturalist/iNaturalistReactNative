import { Platform } from "react-native";
import DeviceInfo from "react-native-device-info";

const isTestFlight = (): boolean => Platform.OS === "ios"
  && DeviceInfo.getInstallerPackageNameSync( ) === "TestFlight";

export default isTestFlight;
