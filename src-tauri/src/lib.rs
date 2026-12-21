mod cmds;
mod dapodik;
mod db;
mod drive;
mod sesi;
mod web;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
	let builder = tauri::Builder::default();
	#[cfg(desktop)]
	let builder = builder.plugin(tauri_plugin_updater::Builder::new().build()).plugin(tauri_plugin_process::init());
	builder
		.setup(|app| {
			let dir = dapodik::data_dir(app.handle())?;
			std::fs::create_dir_all(&dir)?;
			tauri::Manager::manage(app, db::open(&dir));
			tauri::Manager::manage(app, sesi::SesiState::default());
			tauri::Manager::manage(app, web::WebState::default());
			tauri::Manager::manage(app, drive::DriveState::default());
			Ok(())
		})
		.invoke_handler(tauri::generate_handler![
			dapodik::dapodik_request,
			dapodik::save_sample,
			dapodik::open_samples_dir,
			cmds::db_query,
			cmds::db_execute,
			cmds::db_batch,
			cmds::auth_login,
			cmds::auth_logout,
			cmds::auth_change_password,
			cmds::auth_reset_password,
			cmds::user_set_password,
			cmds::users_create,
			cmds::db_backup,
			cmds::db_backup_list,
			cmds::db_restore,
			cmds::open_data_dir,
			cmds::reveal_file,
			cmds::http_post_json,
			cmds::guru_set_local_user,
			cmds::users_set_password,
			cmds::save_to_downloads,
			cmds::simpan_pdf,
			cmds::buka_tautan,
			sesi::sesi_buka,
			sesi::sesi_tutup,
			sesi::sesi_status,
			drive::drive_buat_paket,
			drive::drive_buka_paket,
			drive::drive_buat_kiriman,
			drive::drive_periksa_kiriman,
			drive::drive_terapkan,
			drive::drive_buka_folder,
			drive::drive_baca_folder,
			drive::drive_relay_info,
			drive::drive_unggah
		])
		.build(tauri::generate_context!())
		.expect("gagal menjalankan NILAPOR")
		.run(|app, event| {
			if let tauri::RunEvent::Exit = event {
				sesi::tutup(app);
			}
		});
}
