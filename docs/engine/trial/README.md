# Trial, December 25, 2026: one ray-traced street, two ways

Our corner (Fifth and W 23rd, 1.26 million triangles, 97 lamps, plain colors, no glass), one ray per pixel and one shadow ray per lamp within 45 m: 2.52 million rays, 960x540.
Left in `lamps_native_and_webgpu.jpg`: native, Rust with wgpu 31 on Vulkan's ray queries. Right: WebGPU in Chromium with our own bounding tree in a compute shader. 10 of 518,400 pixels differ.
Times are this container's processor imitating a graphics card (Mesa lavapipe against SwiftShader): they say nothing about a real card or about which way is faster there.

Scratch code to repeat it, not part of the game. The scene comes from `tools/unreal/` on `claude/unreal-74`; paths in the files point at the session's scratch folder. Software Vulkan: `apt-get install mesa-vulkan-drivers`.
