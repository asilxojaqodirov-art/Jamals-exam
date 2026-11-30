using System.Collections.Generic;
using System.IO;
using System.IO.IsolatedStorage;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Ink;
using System.Windows.Input;
using System.Windows.Media;

namespace JamalsExam.Student.Views;
/// <summary>Unbounded pages of native WPF ink; snapshots persist per attempt/module/question.</summary>
public partial class BlackboardView : UserControl
{
    private readonly List<byte[]> _pages=new();
    private readonly Stack<byte[]> _undo=new(),_redo=new();
    private int _page;
    private string _key="";
    private bool _loading;
    public event Action<bool>? ExpandedChanged;
    public event Action? CloseRequested;
    public BlackboardView()
    {
        InitializeComponent();
        Ink.DefaultDrawingAttributes.Color=Colors.Black;
        Ink.DefaultDrawingAttributes.Width=3;Ink.DefaultDrawingAttributes.Height=3;
        Ink.PreviewMouseDown+=(_,_)=>{if(!_loading)Snapshot();};
        Ink.PreviewMouseUp+=(_,_)=>Persist();
    }
    private static byte[] Serialize(StrokeCollection strokes)
    {using var ms=new MemoryStream();strokes.Save(ms);return ms.ToArray();}
    private static StrokeCollection Deserialize(byte[] bytes)
    {if(bytes.Length==0)return new StrokeCollection();using var ms=new MemoryStream(bytes);return new StrokeCollection(ms);}
    private byte[] Capture()=>Serialize(Ink.Strokes);
    private void Snapshot(){_undo.Push(Capture());_redo.Clear();}
    private void Persist()
    {
        if(_loading||_key.Length==0)return;
        _pages[_page]=Capture();
        using var storage=IsolatedStorageFile.GetUserStoreForAssembly();
        using var stream=new IsolatedStorageFileStream(_key,FileMode.Create,storage);
        using var writer=new BinaryWriter(stream);
        writer.Write(_pages.Count);
        foreach(var page in _pages){writer.Write(page.Length);writer.Write(page);}
    }
    public void Open(string attemptId,string module,int question)
    {
        var key="ink_"+attemptId.Replace("-", "")+"_"+module+"_"+question+".bin";
        if(key==_key)return;
        Persist();_loading=true;_key=key;_pages.Clear();_page=0;_undo.Clear();_redo.Clear();
        using(var storage=IsolatedStorageFile.GetUserStoreForAssembly())
        if(storage.FileExists(_key))
        {
            try
            {
                using var stream=new IsolatedStorageFileStream(_key,FileMode.Open,storage);
                using var reader=new BinaryReader(stream);
                var count=reader.ReadInt32();if(count<0||count>100000)throw new InvalidDataException();
                for(var i=0;i<count;i++){var length=reader.ReadInt32();if(length<0||length>20_000_000)throw new InvalidDataException();_pages.Add(reader.ReadBytes(length));}
            }
            catch(Exception ex) when(ex is IOException or InvalidDataException){_pages.Clear();}
        }
        if(_pages.Count==0)_pages.Add(Array.Empty<byte>());
        ShowPage();_loading=false;
    }
    private void ShowPage(){_loading=true;Ink.Strokes=Deserialize(_pages[_page]);PageLabel.Text=$"Page {_page+1} / Infinite";_undo.Clear();_redo.Clear();_loading=false;}
    private void InkChanged(object sender,RoutedEventArgs e)=>Persist();
    private void PreviousPageClick(object sender,RoutedEventArgs e){if(_page==0)return;Persist();_page--;ShowPage();}
    private void NextPageClick(object sender,RoutedEventArgs e){if(_page>=_pages.Count-1)return;Persist();_page++;ShowPage();}
    private void NewPageClick(object sender,RoutedEventArgs e){Persist();_pages.Add(Array.Empty<byte>());_page=_pages.Count-1;ShowPage();Persist();}
    private void UndoClick(object sender,RoutedEventArgs e){if(_undo.Count==0)return;_redo.Push(Capture());Ink.Strokes=Deserialize(_undo.Pop());Persist();}
    private void RedoClick(object sender,RoutedEventArgs e){if(_redo.Count==0)return;_undo.Push(Capture());Ink.Strokes=Deserialize(_redo.Pop());Persist();}
    private void ClearPageClick(object sender,RoutedEventArgs e)
    {if(MessageBox.Show("Clear this page?","Blackboard",MessageBoxButton.YesNo)!=MessageBoxResult.Yes)return;Snapshot();Ink.Strokes.Clear();Persist();}
    private void ClearAllClick(object sender,RoutedEventArgs e)
    {if(MessageBox.Show("Are you sure? This cannot be undone","Blackboard",MessageBoxButton.OKCancel)!=MessageBoxResult.OK)return;Snapshot();for(var i=0;i<_pages.Count;i++)_pages[i]=Array.Empty<byte>();Ink.Strokes.Clear();Persist();}
    private void PenClick(object sender,RoutedEventArgs e){Ink.EditingMode=InkCanvasEditingMode.Ink;Ink.DefaultDrawingAttributes.IsHighlighter=false;Ink.DefaultDrawingAttributes.Color=Colors.Black;}
    private void HighlightClick(object sender,RoutedEventArgs e){Ink.EditingMode=InkCanvasEditingMode.Ink;Ink.DefaultDrawingAttributes.IsHighlighter=true;Ink.DefaultDrawingAttributes.Color=Colors.Yellow;Ink.DefaultDrawingAttributes.Width=12;Ink.DefaultDrawingAttributes.Height=12;}
    private void StrokeEraseClick(object sender,RoutedEventArgs e){Ink.EditingMode=InkCanvasEditingMode.EraseByStroke;}
    private void PointEraseClick(object sender,RoutedEventArgs e){Ink.EditingMode=InkCanvasEditingMode.EraseByPoint;}
    private void ColorClick(object sender,RoutedEventArgs e){if(sender is Button b){Ink.DefaultDrawingAttributes.IsHighlighter=false;Ink.DefaultDrawingAttributes.Color=(Color)ColorConverter.ConvertFromString(b.Tag.ToString())!;Ink.EditingMode=InkCanvasEditingMode.Ink;}}
    private void ThicknessChanged(object sender,RoutedPropertyChangedEventArgs<double> e){if(Ink==null)return;Ink.DefaultDrawingAttributes.Width=e.NewValue;Ink.DefaultDrawingAttributes.Height=e.NewValue;}
    private void ZoomChanged(object sender,RoutedPropertyChangedEventArgs<double> e){if(Ink==null||ZoomLabel==null)return;Ink.LayoutTransform=new ScaleTransform(e.NewValue,e.NewValue);ZoomLabel.Text=$"{e.NewValue:P0}";}
    private void ZoomOutClick(object sender,RoutedEventArgs e)=>Zoom.Value=Math.Max(Zoom.Minimum,Zoom.Value-.25);
    private void ZoomInClick(object sender,RoutedEventArgs e)=>Zoom.Value=Math.Min(Zoom.Maximum,Zoom.Value+.25);
    private void ResetZoomClick(object sender,RoutedEventArgs e)=>Zoom.Value=1;
    private void FitClick(object sender,RoutedEventArgs e)=>Zoom.Value=Math.Clamp(Scroller.ViewportWidth/900,Zoom.Minimum,Zoom.Maximum);
    private void ScrollWheel(object sender,MouseWheelEventArgs e){if(Keyboard.Modifiers.HasFlag(ModifierKeys.Control)){Zoom.Value=Math.Clamp(Zoom.Value+(e.Delta>0?.1:-.1),Zoom.Minimum,Zoom.Maximum);e.Handled=true;}}
    private void ExpandClick(object sender,RoutedEventArgs e)=>ExpandedChanged?.Invoke(true);
    private void CollapseClick(object sender,RoutedEventArgs e)=>ExpandedChanged?.Invoke(false);
    private void CloseClick(object sender,RoutedEventArgs e)=>CloseRequested?.Invoke();
    public void Save()=>Persist();
}
