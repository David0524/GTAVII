import numpy as np
CAM={'1':((-215,-1010,1080),(-215,325,0),36),'2':((-250,-640,760),(-170,330,0),31),'3':((-255,-560,1330),(-255,370,0),38)}
def project(m,x,z,h=30):
    e,t,l=CAM[m]; e=np.array(e,float); f=np.array(t)-e; f/=np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f); d=np.array([x,-z,h])-e; k=l/36*1920/np.dot(d,f); return round(960+np.dot(d,r)*k,1),round(540-np.dot(d,u)*k,1)
if __name__=='__main__':
    import places
    print('check',project('1',-232,-655,12),'want 943.4,328.2')
    for n,a,b in (('Kafeneio','8th Avenue','West 29th Street'),('Abend','8th Avenue','West 31st Street'),('Ticker','7th Avenue','West 26th Street'),('LaPerla','8th Avenue','West 25th Street'),('Slice','5th Avenue','West 32nd Street'),('Krause','6th Avenue','West 31st Street'),('Lantern','9th Avenue','West 23rd Street'),('Drugs','7th Avenue','West 34th Street'),('Marty','9th Avenue','West 39th Street'),('Zelnick','7th Avenue','West 38th Street'),('Telegraph','8th Avenue','West 34th Street')):
        c=places.cross(a,b)[1]; print(n,c,[project(m,*c) for m in '123'])
