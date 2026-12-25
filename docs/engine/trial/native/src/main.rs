use std::{fs, iter, time::Instant};
use wgpu::*;
const W: u32 = 960; const H: u32 = 540;
fn words(p: &str) -> Vec<u8> { fs::read(p).unwrap() }
fn buf(d: &Device, q: &Queue, b: &[u8], u: BufferUsages) -> Buffer { let r = d.create_buffer(&BufferDescriptor { label: None, size: b.len() as u64, usage: u | BufferUsages::COPY_DST, mapped_at_creation: false }); q.write_buffer(&r, 0, b); r }
fn main() {
    let mut id = InstanceDescriptor::new_without_display_handle(); id.backends = Backends::VULKAN;
    let inst = Instance::new(id);
    let ad = pollster::block_on(inst.request_adapter(&RequestAdapterOptions::default())).unwrap();
    println!("{} | {} | ray query {} | mesh shader {}", ad.get_info().name, ad.get_info().driver_info, ad.features().contains(Features::EXPERIMENTAL_RAY_QUERY), ad.features().contains(Features::EXPERIMENTAL_MESH_SHADER));
    let (d, q) = pollster::block_on(ad.request_device(&DeviceDescriptor { required_features: Features::EXPERIMENTAL_RAY_QUERY, required_limits: ad.limits(), experimental_features: unsafe { ExperimentalFeatures::enabled() }, ..Default::default() })).unwrap();
    let s = words("scene.bin"); let n = u32::from_le_bytes(s[0..4].try_into().unwrap()); let c = words("color.bin"); let l = words("lamps.bin");
    let vb = buf(&d, &q, &s[4..], BufferUsages::BLAS_INPUT | BufferUsages::STORAGE);
    let cb = buf(&d, &q, &c, BufferUsages::STORAGE); let lb = buf(&d, &q, &[&l[0..4], &[0u8; 12], &l[4..]].concat(), BufferUsages::STORAGE);
    let size = BlasTriangleGeometrySizeDescriptor { vertex_format: VertexFormat::Float32x3, vertex_count: n * 3, index_format: None, index_count: None, flags: AccelerationStructureGeometryFlags::OPAQUE };
    let blas = d.create_blas(&CreateBlasDescriptor { label: None, flags: AccelerationStructureFlags::PREFER_FAST_TRACE, update_mode: AccelerationStructureUpdateMode::Build }, BlasGeometrySizeDescriptors::Triangles { descriptors: vec![size.clone()] });
    let mut tlas = d.create_tlas(&CreateTlasDescriptor { label: None, max_instances: 1, flags: AccelerationStructureFlags::PREFER_FAST_TRACE, update_mode: AccelerationStructureUpdateMode::Build });
    tlas[0] = Some(TlasInstance::new(&blas, [1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1., 0.], 0, 0xff, 0, AccelerationStructureInstanceFlags::empty()));
    let t = Instant::now(); let mut e = d.create_command_encoder(&Default::default());
    e.build_acceleration_structures(iter::once(&BlasBuildEntry { blas: &blas, geometry: BlasGeometries::TriangleGeometries(vec![BlasTriangleGeometry { size: &size, vertex_buffer: &vb, first_vertex: 0, vertex_stride: 12, index_buffer: None, first_index: None, transform_buffer: None, transform_buffer_offset: None }]) }), iter::once(&tlas));
    q.submit([e.finish()]); d.poll(PollType::wait_indefinitely()).unwrap(); println!("{n} triangles, structure built in {:.2} s", t.elapsed().as_secs_f32());
    let sc = d.push_error_scope(ErrorFilter::Validation); let m = d.create_shader_module(ShaderModuleDescriptor { label: None, source: ShaderSource::Wgsl(fs::read_to_string("rq.wgsl").unwrap().into()) });
    let _ = pollster::block_on(sc.pop());
    for x in pollster::block_on(m.get_compilation_info()).messages { println!("{:?} {:?} {}", x.message_type, x.location.map(|l| (l.line_number, l.line_position)), x.message); }
    let p = d.create_compute_pipeline(&ComputePipelineDescriptor { label: None, layout: None, module: &m, entry_point: None, compilation_options: Default::default(), cache: None });
    let bytes = (W * H * 16) as u64; let out = d.create_buffer(&BufferDescriptor { label: None, size: bytes, usage: BufferUsages::STORAGE | BufferUsages::COPY_SRC, mapped_at_creation: false }); let back = d.create_buffer(&BufferDescriptor { label: None, size: bytes, usage: BufferUsages::MAP_READ | BufferUsages::COPY_DST, mapped_at_creation: false });
    let bg = d.create_bind_group(&BindGroupDescriptor { label: None, layout: &p.get_bind_group_layout(0), entries: &[BindGroupEntry { binding: 0, resource: tlas.as_binding() }, BindGroupEntry { binding: 1, resource: vb.as_entire_binding() }, BindGroupEntry { binding: 2, resource: cb.as_entire_binding() }, BindGroupEntry { binding: 3, resource: lb.as_entire_binding() }, BindGroupEntry { binding: 4, resource: out.as_entire_binding() }] });
    for k in 0..2 { let t = Instant::now(); let mut e = d.create_command_encoder(&Default::default()); { let mut c = e.begin_compute_pass(&Default::default()); c.set_pipeline(&p); c.set_bind_group(0, &bg, &[]); c.dispatch_workgroups(W.div_ceil(8), H.div_ceil(8), 1); } if k == 1 { e.copy_buffer_to_buffer(&out, 0, &back, 0, bytes); } q.submit([e.finish()]); d.poll(PollType::wait_indefinitely()).unwrap(); println!("frame {W}x{H}: {:.2} s", t.elapsed().as_secs_f32()); }
    back.map_async(MapMode::Read, .., |r| r.unwrap()); d.poll(PollType::wait_indefinitely()).unwrap();
    let v = back.get_mapped_range(..).unwrap(); let f: &[f32] = bytemuck::cast_slice(&v);
    let rays: f64 = f.iter().skip(3).step_by(4).map(|x| *x as f64).sum(); println!("{:.2} million rays a frame", rays / 1e6);
    let mut ppm = format!("P6 {W} {H} 255\n").into_bytes(); for p in f.chunks(4) { for x in &p[..3] { ppm.push((x.clamp(0., 1.).powf(1. / 2.2) * 255.) as u8); } } fs::write("rq.ppm", ppm).unwrap();
}
