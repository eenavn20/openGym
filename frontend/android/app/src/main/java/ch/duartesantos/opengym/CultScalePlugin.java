package ch.duartesantos.opengym;

import android.Manifest;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattDescriptor;
import android.bluetooth.BluetoothGattService;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanResult;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Opt-in, foreground-only Cult Smart Body Fat Scale BLE bridge.
 * This plugin transports raw hex notifications; figma-final/src/scale-protocol.ts validates
 * checksum and stable values. No background service, account, or undisclosed data upload.
 * Supports the unofficial fff0/fff4 protocol; hardware compatibility must be verified.
 */
@CapacitorPlugin(name="CultScale", permissions={
    @Permission(alias="nearby", strings={Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT}),
    @Permission(alias="legacyLocation", strings={Manifest.permission.ACCESS_FINE_LOCATION})
})
public class CultScalePlugin extends Plugin {
    private static final UUID SERVICE=UUID.fromString("0000fff0-0000-1000-8000-00805f9b34fb");
    private static final UUID NOTIFY=UUID.fromString("0000fff4-0000-1000-8000-00805f9b34fb");
    private static final UUID CCCD=UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");
    private BluetoothLeScanner scanner;
    private BluetoothGatt gatt;
    private ScanCallback scanCallback;
    private final Map<String,BluetoothDevice> found=new HashMap<>();
    private boolean scanning=false;

    private BluetoothAdapter adapter(){
        BluetoothManager manager=(BluetoothManager)getContext().getSystemService(Context.BLUETOOTH_SERVICE);
        return manager==null?null:manager.getAdapter();
    }
    private boolean hasPermission(){
        if(Build.VERSION.SDK_INT>=31)
            return ContextCompat.checkSelfPermission(getContext(), Manifest.permission.BLUETOOTH_SCAN)==PackageManager.PERMISSION_GRANTED
                && ContextCompat.checkSelfPermission(getContext(),Manifest.permission.BLUETOOTH_CONNECT)==PackageManager.PERMISSION_GRANTED;
        return ContextCompat.checkSelfPermission(getContext(),Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED;
    }
    @PluginMethod
    public void scan(PluginCall call){
        if(!hasPermission()){
            requestPermissionForAlias(Build.VERSION.SDK_INT>=31?"nearby":"legacyLocation",call,"afterPermission");
            return;
        }
        beginScan(call);
    }
    @PermissionCallback
    private void afterPermission(PluginCall call){
        if(!hasPermission()){call.reject("Bluetooth permission not granted","permission");return;}
        beginScan(call);
    }
    private synchronized void beginScan(PluginCall call){
        BluetoothAdapter a=adapter();
        if(a==null){call.reject("This phone does not support Bluetooth","unsupported");return;}
        if(!a.isEnabled()){call.reject("Turn on Bluetooth in Android settings","bluetooth_off");return;}
        try{
            stopScanning();
            found.clear();
            scanner=a.getBluetoothLeScanner();
            if(scanner==null){call.reject("Bluetooth scanner unavailable","unavailable");return;}
            scanCallback=new ScanCallback(){
                @Override public void onScanResult(int callbackType,ScanResult result){reportDevice(result);}
                @Override public void onScanFailed(int code){
                    JSObject event=new JSObject();event.put("state","scan-error");event.put("code",code);
                    notifyListeners("scaleStatus",event);
                }
            };
            scanner.startScan(scanCallback);
            scanning=true;
            JSObject started=new JSObject();started.put("started",true);call.resolve(started);
            JSObject event=new JSObject();event.put("state","scanning");notifyListeners("scaleStatus",event);
        }catch(SecurityException e){call.reject("Bluetooth permission denied","permission");}
        catch(Exception e){call.reject("Unable to scan: "+e.getMessage(),"scan_failed");}
    }
    private void reportDevice(ScanResult result){
        BluetoothDevice d=result.getDevice();
        if(d==null)return;
        try{
            String name=result.getScanRecord()==null?null:result.getScanRecord().getDeviceName();
            if(name==null||name.trim().isEmpty())name=d.getName();
            if(name==null||name.trim().isEmpty())return;
            // Only expose likely scale names. Do not connect indiscriminately to nearby devices.
            String n=name.toLowerCase(java.util.Locale.ROOT);
            if(!(n.contains("scale")||n.contains("cult")||n.contains("bodyfat")||n.contains("health")||n.contains("weight")))return;
            String address=d.getAddress();
            if(found.put(address,d)==null){
                JSObject v=new JSObject();v.put("id",address);v.put("name",name);v.put("rssi",result.getRssi());
                notifyListeners("scaleFound",v);
            }
        }catch(SecurityException ignored){}
    }
    @PluginMethod
    public void stopScan(PluginCall call){stopScanning();call.resolve();}
    private synchronized void stopScanning(){
        if(!scanning||scanner==null||scanCallback==null)return;
        try{scanner.stopScan(scanCallback);}catch(Exception ignored){}
        scanning=false;scanCallback=null;
    }
    @PluginMethod
    public void connect(PluginCall call){
        if(!hasPermission()){call.reject("Bluetooth permission required","permission");return;}
        String id=call.getString("id", "");
        BluetoothDevice device=found.get(id);
        if(device==null){call.reject("Select a detected scale before connecting","not_found");return;}
        try{
            stopScanning();
            closeGatt();
            JSObject state=new JSObject();state.put("state","connecting");notifyListeners("scaleStatus",state);
            gatt=device.connectGatt(getContext(),false,callback,BluetoothDevice.TRANSPORT_LE);
            call.resolve();
        }catch(Exception e){call.reject("Could not connect: "+e.getMessage(),"connect_failed");}
    }
    @PluginMethod
    public void disconnect(PluginCall call){
        stopScanning();closeGatt();found.clear();
        JSObject state=new JSObject();state.put("state","disconnected");notifyListeners("scaleStatus",state);
        call.resolve();
    }
    private synchronized void closeGatt(){
        if(gatt!=null){try{gatt.disconnect();gatt.close();}catch(Exception ignored){}gatt=null;}
    }
    private final BluetoothGattCallback callback=new BluetoothGattCallback(){
        @Override public void onConnectionStateChange(BluetoothGatt current,int status,int newState){
            if(newState==BluetoothProfile.STATE_CONNECTED && status==BluetoothGatt.GATT_SUCCESS){
                JSObject event=new JSObject();event.put("state","connected");notifyListeners("scaleStatus",event);
                try{current.discoverServices();}catch(SecurityException ignored){}
            }else if(newState==BluetoothProfile.STATE_DISCONNECTED || status!=BluetoothGatt.GATT_SUCCESS){
                JSObject event=new JSObject();event.put("state","disconnected");event.put("code",status);notifyListeners("scaleStatus",event);
                try{current.close();}catch(Exception ignored){}
                if(gatt==current)gatt=null;
            }
        }
        @Override public void onServicesDiscovered(BluetoothGatt current,int status){
            if(status!=BluetoothGatt.GATT_SUCCESS){error("services-unavailable");return;}
            BluetoothGattService service=current.getService(SERVICE);
            BluetoothGattCharacteristic characteristic=service==null?null:service.getCharacteristic(NOTIFY);
            if(characteristic==null){error("protocol-not-detected");return;}
            try{
                if(!current.setCharacteristicNotification(characteristic,true)){error("notifications-unavailable");return;}
                BluetoothGattDescriptor descriptor=characteristic.getDescriptor(CCCD);
                if(descriptor==null){error("notification-descriptor-missing");return;}
                descriptor.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
                if(!current.writeDescriptor(descriptor))error("notifications-unavailable");
            }catch(Exception e){error("notifications-error");}
        }
        @Override public void onDescriptorWrite(BluetoothGatt current,BluetoothGattDescriptor descriptor,int status){
            JSObject event=new JSObject();event.put("state",status==BluetoothGatt.GATT_SUCCESS?"ready":"notification-failed");
            notifyListeners("scaleStatus",event);
        }
        @Override public void onCharacteristicChanged(BluetoothGatt current,BluetoothGattCharacteristic characteristic){
            packet(characteristic.getUuid(),characteristic.getValue());
        }
        @Override public void onCharacteristicChanged(BluetoothGatt current,BluetoothGattCharacteristic characteristic,byte[] value){
            packet(characteristic.getUuid(),value);
        }
    };
    private void error(String code){JSObject event=new JSObject();event.put("state",code);notifyListeners("scaleStatus",event);}
    private void packet(UUID uuid,byte[] bytes){
        if(!NOTIFY.equals(uuid)||bytes==null||bytes.length!=11)return;
        StringBuilder str=new StringBuilder(22);
        for(byte b:bytes)str.append(String.format(java.util.Locale.ROOT,"%02x",b&0xff));
        JSObject event=new JSObject();event.put("hex",str.toString());
        notifyListeners("scaleFrame",event);
    }
    @Override protected void handleOnDestroy(){
        stopScanning();closeGatt();super.handleOnDestroy();
    }
}
