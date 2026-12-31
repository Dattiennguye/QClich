package android.graphics; import java.awt.*;
public class LinearGradient extends Shader { static Color[] cs(int[] c){Color[] r=new Color[c.length];for(int i=0;i<r.length;i++)r[i]=new Color(c[i],true);return r;} static float[] ps(int[] c,float[] p){if(p!=null)return p;p=new float[c.length];for(int i=0;i<p.length;i++)p[i]=i/(p.length-1f);return p;}
 public LinearGradient(float a,float b,float c,float d,int[] col,float[] pos,TileMode m){pt=new LinearGradientPaint(a,b,c==a&&d==b?d+.01f:c,d,ps(col,pos),cs(col));}
 public LinearGradient(float a,float b,float c,float d,int x,int y,TileMode m){this(a,b,c,d,new int[]{x,y},null,m);} }
