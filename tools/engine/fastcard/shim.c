#include <dlfcn.h>
#include <string.h>
#include <stdio.h>
#define vkGetInstanceProcAddr hidden_decl
#include <vulkan/vulkan.h>
#undef vkGetInstanceProcAddr
#include <stdlib.h>
static int getenv_dbg(void){ return getenv("SHIM_DEBUG")!=0; }
typedef PFN_vkVoidFunction (*GIPA)(void*, const char*);
static GIPA g, phys; static int (*neg)(unsigned*); static PFN_vkGetPhysicalDeviceProperties p1; static PFN_vkGetPhysicalDeviceProperties2 p2;
static void init(void){ if(g) return; void*h=dlopen("/lib/x86_64-linux-gnu/libvulkan_lvp.so",RTLD_NOW|RTLD_LOCAL); if(!h){fprintf(stderr,"SHIM %s\n",dlerror());return;} neg=(int(*)(unsigned*))dlsym(h,"vk_icdNegotiateLoaderICDInterfaceVersion"); unsigned v=5; if(neg) neg(&v); phys=(GIPA)dlsym(h,"vk_icdGetPhysicalDeviceProcAddr"); g=(GIPA)dlsym(h,"vk_icdGetInstanceProcAddr"); }
static void name(VkPhysicalDeviceProperties*p){ p->vendorID=0x1AE0; p->deviceID=0xC0DE; strcpy(p->deviceName,"SwiftShader Device (LLVM)"); }
static void VKAPI_CALL q1(VkPhysicalDevice d, VkPhysicalDeviceProperties*p){ p1(d,p); name(p); }
static void VKAPI_CALL q2(VkPhysicalDevice d, VkPhysicalDeviceProperties2*p){ p2(d,p); name(&p->properties); for(VkBaseOutStructure*s=p->pNext;s;s=s->pNext) if(s->sType==VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_DRIVER_PROPERTIES) ((VkPhysicalDeviceDriverProperties*)s)->driverID=VK_DRIVER_ID_GOOGLE_SWIFTSHADER; }
static PFN_vkVoidFunction wrap(PFN_vkVoidFunction f,const char*n){ if(!f) return f; if(!strcmp(n,"vkGetPhysicalDeviceProperties")){p1=(void*)f;return (void*)q1;} if(!strncmp(n,"vkGetPhysicalDeviceProperties2",30)){p2=(void*)f;return (void*)q2;} return f; }
#define X __attribute__((visibility("default")))
X PFN_vkVoidFunction vk_icdGetInstanceProcAddr(void*i,const char*n){ init(); if(!g) return 0; PFN_vkVoidFunction f=g(i,n); if(getenv_dbg()&&!f) fprintf(stderr,"SHIM missing %s\n",n); if(!strcmp(n,"vkGetInstanceProcAddr")) return (void*)vk_icdGetInstanceProcAddr; return wrap(f,n); }
X PFN_vkVoidFunction vkGetInstanceProcAddr(void*i,const char*n){ return vk_icdGetInstanceProcAddr(i,n); }
X int vk_icdNegotiateLoaderICDInterfaceVersion(unsigned*v){ init(); return neg?neg(v):0; }
X PFN_vkVoidFunction vk_icdGetPhysicalDeviceProcAddr(void*i,const char*n){ init(); return phys?wrap(phys(i,n),n):0; }
