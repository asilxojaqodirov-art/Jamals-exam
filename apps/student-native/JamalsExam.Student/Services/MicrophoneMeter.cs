using System.Runtime.InteropServices;

namespace JamalsExam.Student.Services;
/// <summary>Native Windows Core Audio peak meter. Reads levels only; no recording or transmission.</summary>
public sealed class MicrophoneMeter : IDisposable
{
    private IMMDeviceEnumerator? _enumerator;
    private IMMDevice? _device;
    private IAudioMeterInformation? _meter;
    private static readonly Guid MeterId = new("C02216F6-8C67-4B5B-9D00-D008E73E0064");
    public bool TryOpen()
    {
        try
        {
            _enumerator=(IMMDeviceEnumerator)Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("BCDE0395-E52F-467C-8E3D-C4579291692E"))!)!;
            _enumerator.GetDefaultAudioEndpoint(1,0,out _device); // eCapture, eConsole
            var iid=MeterId;
            _device.Activate(ref iid,23,IntPtr.Zero,out var meter);
            _meter=(IAudioMeterInformation)meter;
            return true;
        }
        catch { Dispose();return false; }
    }
    public int Level
    {
        get { try { if(_meter==null)return 0;_meter.GetPeakValue(out var peak);return Math.Clamp((int)(peak*100),0,100); } catch {return 0;} }
    }
    public void Dispose()
    {
        if(_meter!=null)Marshal.ReleaseComObject(_meter);
        if(_device!=null)Marshal.ReleaseComObject(_device);
        if(_enumerator!=null)Marshal.ReleaseComObject(_enumerator);
        _meter=null;_device=null;_enumerator=null;
    }
    [ComImport,Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IMMDeviceEnumerator
    {
        void EnumAudioEndpoints(int dataFlow,uint stateMask,out IntPtr devices);
        void GetDefaultAudioEndpoint(int dataFlow,int role,out IMMDevice device);
    }
    [ComImport,Guid("D666063F-1587-4E43-81F1-B948E807363F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IMMDevice
    {
        void Activate(ref Guid iid,uint clsctx,IntPtr activationParams,[MarshalAs(UnmanagedType.IUnknown)]out object instance);
    }
    [ComImport,Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioMeterInformation
    {
        void GetPeakValue(out float peak);
        void GetMeteringChannelCount(out uint channels);
        void GetChannelsPeakValues(uint channelCount,[Out,MarshalAs(UnmanagedType.LPArray,SizeParamIndex=0)]float[] levels);
        void QueryHardwareSupport(out uint flags);
    }
}
