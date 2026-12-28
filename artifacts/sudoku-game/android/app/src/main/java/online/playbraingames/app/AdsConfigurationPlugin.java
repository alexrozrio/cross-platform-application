package online.playbraingames.app;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AdsConfiguration")
public class AdsConfigurationPlugin extends Plugin {
    @PluginMethod
    public void getConfiguration(PluginCall call) {
        call.resolve(AdsConfiguration.toJSObject());
    }

    @PluginMethod
    public void setAdFree(PluginCall call) {
        Boolean adFree = call.getBoolean("adFree");
        if (adFree == null) {
            call.reject("The ad-free value is required.");
            return;
        }

        if (getActivity() instanceof MainActivity) {
            ((MainActivity) getActivity()).setUserAdFree(adFree);
        } else {
            AdsConfiguration.USER_AD_FREE = adFree;
        }
        call.resolve();
    }

    @PluginMethod
    public void setRemoteAdConfig(PluginCall call) {
        Boolean banner = call.getBoolean("banner");
        Boolean nativeEnabled = call.getBoolean("native");
        if (banner == null || nativeEnabled == null) {
            call.reject("Both banner and native values are required.");
            return;
        }

        if (getActivity() instanceof MainActivity) {
            ((MainActivity) getActivity()).setRemoteAdConfig(banner, nativeEnabled);
        } else {
            AdsConfiguration.REMOTE_BANNER_ENABLED = banner;
            AdsConfiguration.REMOTE_NATIVE_ENABLED = nativeEnabled;
        }
        call.resolve();
    }
}
