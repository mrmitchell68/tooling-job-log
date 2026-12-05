/* Tooling Job Log — crew demo: the log form for each machine type.
   The six Machine settings sections (Clamp, Ejection, Injection, Charging, Temperature, Production) come straight from the main
   app's MS_DEFS (same ids, labels, 1 / 2 / 3 stages, =all, 4th value, check boxes), so whatever the crew logs maps 1:1 onto
   Allen's Machine settings. The other sections are the fields printed on Allen's paper sheets
   (Injection Mold Settings Template_TMC.docx — red dot, and _Yizumi.docx — blue dot) that the main app has no box for yet.
   Field types: text, num, sel (options), yn (NO / YES), date, area, multi (several labelled boxes on one row). */
(function(){
"use strict";
var YN = ["NO", "YES"];
function t(id, label, extra){ var o={id:id, label:label, type:"text"}; for(var k in extra||{}) o[k]=extra[k]; return o; }
function n(id, label, unit){ return {id:id, label:label, type:"num", unit:unit||""}; }
function sel(id, label, opts){ return {id:id, label:label, type:"sel", opts:opts}; }
function yn(id, label){ return {id:id, label:label, type:"sel", opts:YN}; }
function m(id, label, cols){ return {id:id, label:label, type:"multi", cols:cols}; }

// Page 1 of both sheets — "Mold Setting Information"
function moldInfo(tmc){
  return {id:"moldInfo", title:"Mold setting information", sheet:true, params:[
    {id:"date_recorded", label:"Date recorded", type:"date"},
    t("initials", "Initials"),
    t("machine_no", "Machine number #", {sug:"machineNumber"}),
    n("tonnage", "Tonnage", "ton"),
  ].concat(tmc? [t("original_no", "Original #")] : []).concat([
    t("customer", "Customer", {sug:"customer"}),
    t("part_number", "Part number", {sug:"partNumber"}),
    t("color", "Color", {sug:"color"}),
    t("part_name", "Part name", {sug:"partName"}),
    t("material_common", "Material common name", {sug:"material"}),
    t("material_tech", "Technical name", {sug:"materialTech"}),
    yn("dryer", "Material dryer"),
    n("dryer_temp", "Dryer temp", "°F"),
    sel("cooling", "Cooling", ["Chiller", "Tower"]),
    n("thermolator_temp", "Thermolator temp", "°F"),
    n("cavities_no", "No. of cavities"),
    yn("hyd_corepull", "Hydraulic corepull"),
    t("inserts", "Inserts"),
    t("ejection_type", "Ejection"),
    n("machine_cycle", "Machine cycle time", "s"),
    sel("machine_setup", "Machine setup", ["Automatic", "Semi-automatic", "Conveyor", "Ramp"]),
    {id:"info_notes", label:"Notes", type:"area"}
  ])};
}
// Page 2 of both sheets — "Mold Hanging Notes"
var HANGING = {id:"hanging", title:"Mold hanging notes", sheet:true, params:[
  t("eye_bolt", "Eye bolt thread size"),
  t("mold_locks", "Mold lock(s)"),
  t("ej_rod_thread", "Ejector rods — thread size"),
  t("ej_rod_length", "Ejector rods — rod length"),
  t("clamp_notes", "Clamp notes"),
  t("nozzle_radius", "Nozzle radius"),
  t("nozzle_orifice", "Nozzle orifice"),
  {id:"hang_other", label:"Other notes", type:"area"}
]};

var TMC_EXTRA = [
  {id:"tmcMonitor", title:"Machine monitor (TMC)", sheet:true, params:[
    n("mon_cycle", "Cycle time", "s"), n("mon_mold_protect", "Mold protect time", "s"), n("mon_ej_counter", "Ejector counter"),
    n("mon_cycle_int", "Cycle interval time", "s"), n("mon_shot_counter", "Shot counter"), n("mon_clamp_bp", "Clamp back pressure time", "s"),
    n("mon_clamp_close", "Clamp close monitor time", "s"), n("mon_clamp_open", "Clamp open monitor time", "s"),
    n("mon_air_int", "Air blast interval time", "s"), n("mon_air_delay_m", "Air blast delay time-M", "s"), n("mon_air_m", "Air blast time-M", "s"),
    n("mon_inj", "Injection monitor time", "s"), n("mon_cooling", "Cooling time", "s"), n("mon_lube_counter", "Lubrication counter"),
    n("mon_lube_time", "Lubrication time", "s"), n("mon_part_counter", "Part counter"), n("mon_cav", "Cavities no. on mold"),
    n("mon_charge", "Charge monitor time", "s"), n("mon_intrusion", "Intrusion time", "s"), n("mon_charge_delay", "Charge delay time", "s"),
    n("mon_air_delay_f", "Air blast delay time-F", "s"), n("mon_air_f", "Air blast time-F", "s")]},
  {id:"tmcMoldHeight", title:"Automatic mold height adjustment", sheet:true, params:[
    n("mh_thick", "Pre-set mold thickness"), n("mh_force", "Pre-set clamping force", "ton"),
    n("mh_press", "Mold height adj. pressure"), n("mh_speed", "Mold height adj. speed")]},
  {id:"tmcScrew", title:"Screw & carriage", sheet:true, params:[
    m("car_move", "Carriage move", ["Pressure", "Pressure", "Speed", "Speed", "Speed"]),
    m("car_pt", "Carriage PT", ["PT21", "PT20", "PT22"]),
    m("scr_press", "Screw rotate / charge pressure", ["1", "2", "3"]),
    m("scr_pt", "Screw PT", ["PT1", "PT2", "PT3"]),
    m("scr_speed", "Screw speed", ["1", "2", "3"]),
    m("scr_pt_timer", "Screw PT1 / PT2 / timer", ["PT1", "PT2", "Timer"]),
    m("suck_back", "Suck back", ["Pressure", "PT", "Speed", "Timer"]),
    yn("bp_monitor", "Back pressure monitor"), n("bp_delay", "Back pressure delay time", "s"), n("bp_min", "Back pressure minimum pressure")]},
  {id:"tmcTemp", title:"Temperature settings (TMC)", sheet:true, params:[
    n("cold_start", "Cold start prot. time", "min"), n("heater_cutoff", "Danger! Heater cut-off temperature", "°F"),
    m("zone_power", "Power switch H1–H6", ["H1", "H2", "H3", "H4", "H5", "H6"]),
    m("zone_high", "High alarm H1–H6", ["H1", "H2", "H3", "H4", "H5", "H6"]),
    m("zone_low", "Low alarm H1–H6", ["H1", "H2", "H3", "H4", "H5", "H6"])]},
  {id:"tmcInject", title:"Injection & cushion monitor", sheet:true, params:[
    m("inj_speed47", "Speed stages 7 · 6 · 5 · 4", ["7", "6", "5", "4"]),
    m("inj_pos47", "Position stages 7 · 6 · 5 · 4", ["7", "6", "5", "4"]),
    m("inj_press47", "Pressure stages 7 · 6 · 5 · 4", ["7", "6", "5", "4"]),
    n("inj_mon_time", "Injection monitor time", "s"),
    sel("transfer_mode", "Transfer mode", ["Pressure", "Position", "Timer"]),
    m("transfer_set", "Transfer set for", ["Pressure", "Position", "Timer"]),
    m("cushion_limit", "Cushion limit PT", ["Low", "High"])]},
  {id:"tmcCore", title:"Corepull 1 · 2 · 3", sheet:true, params:[
    m("cp1_out", "Corepull 1 out", ["Press", "PT", "Speed", "Timer"]), m("cp1_in", "Corepull 1 in", ["Press", "PT", "Speed", "Timer"]),
    m("cp2_out", "Corepull 2 out", ["Press", "PT", "Speed", "Timer"]), m("cp2_in", "Corepull 2 in", ["Press", "PT", "Speed", "Timer"]),
    m("cp3_out", "Corepull 3 out", ["Press", "PT", "Speed", "Timer"]), m("cp3_in", "Corepull 3 in", ["Press", "PT", "Speed", "Timer"]),
    t("cp1_pulse", "Corepull 1 pulse C"), n("core1_press", "Core 1 pressure")]}
];

var YZ_EXTRA = [
  {id:"yzProduction", title:"Production (Yizumi screen)", sheet:true, params:[
    n("yz_counter", "Production counter"), n("yz_max_cycle", "Max cycle time", "s")]},
  {id:"yzNozzle", title:"Nozzle", sheet:true, params:[
    m("yz_noz_fwd_before", "Forward before limit switch", ["Force", "Velocity"]),
    m("yz_noz_fwd_after", "Forward after limit switch", ["Force", "Velocity"]),
    n("yz_noz_contact", "Contact force"), n("yz_noz_buildup", "Force build-up time", "s"),
    t("yz_noz_back_mode", "Backward mode"), m("yz_noz_back", "Backward", ["Force", "Velocity", "Time"])]},
  {id:"yzHeating", title:"Heating", sheet:true, params:[
    m("yz_tol_high", "Tolerance high", ["Z1", "Z2", "Z3", "Z4", "Z5"]),
    m("yz_tol_low", "Tolerance low", ["Z1", "Z2", "Z3", "Z4", "Z5"]),
    n("yz_standby", "Standby temperature", "°F")]},
  {id:"yzPlasticize", title:"Plasticize", sheet:true, params:[
    m("yz_charge_rpm", "Charge rpm", ["1", "2", "3"]), m("yz_plast_to", "To (in)", ["1", "2", "3"]),
    n("yz_delay_plast", "Delay plast", "s"),
    t("yz_dec_before_mode", "Decompression before — mode"), m("yz_dec_before", "Decompression before", ["Press", "Vel", "Pos", "Time"]),
    t("yz_dec_after_mode", "Decompression after — mode"), m("yz_dec_after", "Decompression after", ["Press", "Vel", "Pos", "Time"])]},
  {id:"yzValve", title:"Valve gate", sheet:true, params:[
    yn("yz_vg_use", "Use valve gate"),
    t("yz_vg_open_mode", "Open at inject — mode"), m("yz_vg_open", "Open at inject", ["mm", "s"]),
    t("yz_vg_close_mode", "Close at inject — mode"), m("yz_vg_close", "Close at inject", ["mm", "s"]),
    yn("yz_vg_hold_use", "Open at hold — use"), m("yz_vg_hold", "Open at hold", ["Delay", "Time", "Force"])]},
  {id:"yzInject", title:"Injection (Yizumi screen)", sheet:true, params:[
    n("yz_cut_pos", "Cut-off screw position", "in"), n("yz_cut_time", "Cut-off inject time", "s"),
    n("yz_cut_press", "Cut-off inject pressure", "psi"), n("yz_allow_press", "Allowable inject pressure", "psi")]},
  {id:"yzEjector", title:"Ejector (Yizumi screen)", sheet:true, params:[
    t("yz_ej_mode", "Ejector mode"), n("yz_ej_shake", "Shake counter")]},
  {id:"yzCore", title:"Core", sheet:true, params:[
    yn("yz_core1_use", "Core 1 use"), yn("yz_core2_use", "Core 2 use"),
    t("yz_core_in_mode", "Core in mode"), t("yz_core_out_mode", "Core out mode"),
    m("yz_core_pos", "Core positions", ["Core 1", "Core 2"]),
    m("yz_core_in", "Core in", ["Press", "Vel", "Hold", "Screw cnt"]),
    m("yz_core_out", "Core out", ["Press", "Vel", "Hold", "Screw cnt"]),
    t("yz_core_priority", "Priority")]},
  {id:"yzMold", title:"Mold (Yizumi screen)", sheet:true, params:[
    m("yz_close", "Close stages", ["1", "2", "3", "Protect", "High"]),
    n("yz_protect_time", "Protect time", "s"), n("yz_clamp_force", "Clamp force", "ton"),
    m("yz_open", "Open stages", ["1", "2", "End"])]}
];

// robot steps used on Allen's robots (Engel QuickEditor). 04–07 are not used and are never shown or prompted.
var ROBOT_STEPS = ["01", "02", "03", "08", "09", "10", "11", "12", "13"];
var ROBOT_AX = ["X", "Y", "Z", "A", "C", "T"];

var PHOTO_CATS = [
  {id:"moldClamps", label:"Mold clamps", icon:"🔩", hint:"Clamps holding the mold in the machine"},
  {id:"nozzleTip", label:"Nozzle tip", icon:"🎯", hint:"Nozzle tip, radius and orifice"},
  {id:"ejectorRods", label:"Ejector rods & sizes", icon:"📏", hint:"Rods, thread size and length"},
  {id:"waterHoses", label:"Water hoses", icon:"💧", hint:"Water hoses going into the mold"},
  {id:"thermoHot", label:"Thermolator & hot runner", icon:"🌡️", hint:"Thermolator and hot runner hookup"},
  {id:"hydraulics", label:"Hydraulics", icon:"⚙️", hint:"Hydraulic lines and corepull"},
  {id:"airLines", label:"Air lines", icon:"💨", hint:"Air lines and air blast"},
  {id:"other", label:"Other", icon:"＋", hint:"Anything else — give it a name"}
];

function sections(machineType, MS_DEFS){
  var ms = MS_DEFS.map(function(s){ return {id:s.id, title:s.title, ms:true, staged:s.staged, params:s.params.map(function(p){ return {id:p[0], label:p[1], check:p[2]==="check"}; })}; });
  var tmc = machineType==="TMC";
  return [moldInfo(tmc), HANGING].concat(ms, tmc? TMC_EXTRA : YZ_EXTRA);
}
window.CrewForms = {sections:sections, ROBOT_STEPS:ROBOT_STEPS, ROBOT_AX:ROBOT_AX, PHOTO_CATS:PHOTO_CATS};
})();
