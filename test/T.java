package vn.vigo.lich;
import java.util.*;
public class T { public static void main(String[] a){
 if(a[0].equals("dump")){ StringBuilder b=new StringBuilder(); for(int j=Lunar.jdn(1,1,1900);j<=Lunar.jdn(31,12,2100);j++){Lunar l=Lunar.of(j);int[] s=Lunar.solar(j);b.append(j+" "+s[0]+"/"+s[1]+"/"+s[2]+" "+l.d+" "+l.m+" "+l.y+" "+l.leap+" "+l.len+" "+Lunar.holidays(j).size()+"\n");} System.out.print(b);return;}
 Planner.Config c=new Planner.Config(); 
 Planner.Event e=new Planner.Event(); e.id="g";e.title="Giỗ ông";e.lunar=true;e.rep='y';e.jd=Lunar.jdn(30,12,2024);e.leads=new int[]{0,1440,10080}; e.gio=true;e.guests=8;e.done.put(Lunar.jdn(7,1,2027),5); c.events.add(e);
 Planner.Event f=new Planner.Event(); f.id="h";f.title="Họp";f.rep='w';f.jd=Lunar.jdn(28,12,2026);f.min=9*60;f.leads=new int[]{10,120};c.events.add(f);
 long t=(long)Lunar.jdn(28,12,2026)*1440+500, end=t+1440*45; int steps=0,n=0; Set<String> seen=new HashSet<String>();
 while(t<end){long x=Planner.next(c,t); if(x<=t)throw new RuntimeException("stuck"); for(Planner.Hit h:Planner.between(c,t,x)){n++; int[] s=Lunar.solar((int)(h.at/1440)); if(!h.key.equals("daily")||n<4)System.out.println(s[0]+"/"+s[1]+" "+Planner.hm((int)(h.at%1440))+" | "+h.title+" | "+h.text.replace("\n"," / ")); if(!seen.add(h.key+h.at))throw new RuntimeException("dup");} t=x;steps++;}
 System.out.println("stepwise "+n+" vs bulk "+Planner.between(c,(long)Lunar.jdn(28,12,2026)*1440+500,t).size());
}}
