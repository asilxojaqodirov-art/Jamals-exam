using System.Globalization;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Shapes;
using JamalsExam.Student.Services;
namespace JamalsExam.Student.Views;
public partial class CalculatorWindow : Window
{
    private double _scale=24,_centerX,_centerY;private Point? _drag;
    public CalculatorWindow(bool graphEnabled)
    {InitializeComponent();if(!graphEnabled)Tabs.Items.Remove(GraphTab);}
    private void Compute()
    {
        try{var input=Expression.Text;var result=MathExpression.Evaluate(input);History.Text=input+" =";Expression.Text=result.ToString("G12",CultureInfo.InvariantCulture);}
        catch{History.Text="Error";}
    }
    private void ExpressionKeyDown(object sender,KeyEventArgs e){if(e.Key==Key.Enter){Compute();e.Handled=true;}}
    private void ButtonClick(object sender,RoutedEventArgs e)
    {
        var text=((Button)sender).Content.ToString();
        switch(text)
        {
            case "=":Compute();break;
            case "C":Expression.Clear();History.Text="";break;
            case "⌫":if(Expression.Text.Length>0)Expression.Text=Expression.Text[..^1];break;
            case "√":Expression.Text+="sqrt(";break;
            case "x²":Expression.Text+="^2";break;
            case "1/x":Expression.Text="1/("+Expression.Text+")";break;
            case "%":Expression.Text+="/100";break;
            default:Expression.Text+=text;break;
        }
        Expression.Focus();Expression.CaretIndex=Expression.Text.Length;
    }
    private void PlotClick(object sender,RoutedEventArgs e)=>Plot();
    private void GraphZoomIn(object sender,RoutedEventArgs e){_scale*=1.4;Plot();}
    private void GraphZoomOut(object sender,RoutedEventArgs e){_scale/=1.4;Plot();}
    private void GraphReset(object sender,RoutedEventArgs e){_scale=24;_centerX=_centerY=0;Plot();}
    private void GraphSizeChanged(object sender,SizeChangedEventArgs e)=>Plot();
    private void GraphMouseDown(object sender,MouseButtonEventArgs e){_drag=e.GetPosition(GraphCanvas);GraphCanvas.CaptureMouse();}
    private void GraphMouseUp(object sender,MouseButtonEventArgs e){_drag=null;GraphCanvas.ReleaseMouseCapture();}
    private void GraphMouseMove(object sender,MouseEventArgs e){if(_drag==null)return;var next=e.GetPosition(GraphCanvas);_centerX+=(_drag.Value.X-next.X)/_scale;_centerY+=(next.Y-_drag.Value.Y)/_scale;_drag=next;Plot();}
    private void Plot()
    {
        if(GraphCanvas==null||Functions==null||TableText==null)return;
        GraphCanvas.Children.Clear();var w=GraphCanvas.ActualWidth;var h=GraphCanvas.ActualHeight;if(w<=0||h<=0)return;
        double Px(double x)=>w/2+(x-_centerX)*_scale;
        double Py(double y)=>h/2-(y-_centerY)*_scale;
        var grid=new SolidColorBrush(Color.FromRgb(42,58,52));
        var left=_centerX-w/2/_scale;var right=_centerX+w/2/_scale;
        var bottom=_centerY-h/2/_scale;var top=_centerY+h/2/_scale;
        for(var x=Math.Ceiling(left);x<right&&GraphCanvas.Children.Count<1000;x++)DrawLine(Px(x),0,Px(x),h,x==0?Brushes.White:grid);
        for(var y=Math.Ceiling(bottom);y<top&&GraphCanvas.Children.Count<2000;y++)DrawLine(0,Py(y),w,Py(y),y==0?Brushes.White:grid);
        var functions=Functions.Text.Split(new[]{'\r','\n'},StringSplitOptions.RemoveEmptyEntries).Take(3).Select(x=>x.Trim().StartsWith("y=",StringComparison.OrdinalIgnoreCase)?x.Trim()[2..]:x.Trim()).ToArray();
        var colors=new Brush[]{new SolidColorBrush(Color.FromRgb(60,184,92)),Brushes.Orange,Brushes.Magenta};
        for(var i=0;i<functions.Length;i++)
        {
            Point? prev=null;
            for(var pixel=0;pixel<w;pixel+=2)
            {
                var xx=left+pixel/_scale;double yy;
                try{yy=MathExpression.Evaluate(functions[i],xx);}catch{prev=null;continue;}
                var pos=new Point(pixel,Py(yy));
                if(prev!=null&&Math.Abs(pos.Y-prev.Value.Y)<h*2)DrawLine(prev.Value.X,prev.Value.Y,pos.X,pos.Y,colors[i]);
                prev=pos;
            }
        }
        if(functions.Length>0)TableText.Text=string.Join("  ",Enumerable.Range(-5,11).Select(x=>{try{return $"{x}:{MathExpression.Evaluate(functions[0],x):G3}";}catch{return $"{x}:err";}}));
    }
    private void DrawLine(double x1,double y1,double x2,double y2,Brush color)
    {GraphCanvas.Children.Add(new Line{X1=x1,Y1=y1,X2=x2,Y2=y2,Stroke=color,StrokeThickness=1.5,IsHitTestVisible=false});}
}
