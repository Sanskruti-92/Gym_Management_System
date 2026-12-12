
let members = JSON.parse(localStorage.getItem("fz_members")) || [];
let payments = JSON.parse(localStorage.getItem("fz_payments")) || [];
let attendance = JSON.parse(localStorage.getItem("fz_attendance")) || [];

const $ = id => document.getElementById(id);

const plans = {
  500: {name:"Monthly", days:30},
  1300: {name:"3 Months", days:90},
  2400: {name:"6 Months", days:180},
  4500: {name:"Yearly", days:365}
};

function save() {
  localStorage.setItem("fz_members", JSON.stringify(members));
  localStorage.setItem("fz_payments", JSON.stringify(payments));
  localStorage.setItem("fz_attendance", JSON.stringify(attendance));
}

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;",
    '"':"&quot;", "'":"&#39;"
  })[c]);
}

function money(value) {
  return "₹" + Number(value).toLocaleString("en-IN");
}

function today() {
  return new Date().toLocaleDateString();
}

function getStatus(member) {
  return member.expiry >= new Date().toISOString().slice(0,10)
    ? "Active" : "Expired";
}

function addDays(date, days) {
  let d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0,10);
}

function showPage(id, button) {
  document.querySelectorAll(".page").forEach(p =>
    p.classList.add("hidden")
  );

  $(id).classList.remove("hidden");

  document.querySelectorAll(".nav").forEach(n =>
    n.classList.remove("active")
  );

  if (button) button.classList.add("active");
  else document.querySelectorAll(".nav").forEach(n => {
    if (n.getAttribute("onclick").includes(id))
      n.classList.add("active");
  });

  const titles = {
    dashboard:"Dashboard Overview",
    members:"Member Management",
    attendance:"Attendance Management",
    payments:"Payment Management",
    plans:"Membership Plans",
    reports:"Gym Reports"
  };

  $("pageTitle").innerText = titles[id];
  update();
}

function registerMember(e) {
  e.preventDefault();

  const price = Number($("memberPlan").value);
  const plan = plans[price];

  const member = {
    id: Date.now(),
    name: $("memberName").value.trim(),
    phone: $("memberPhone").value.trim(),
    email: $("memberEmail").value.trim(),
    price,
    plan: plan.name,
    expiry: addDays(new Date().toISOString().slice(0,10), plan.days)
  };

  if (!/^\d{10}$/.test(member.phone)) {
    alert("Enter a valid 10-digit phone number.");
    return;
  }

  members.unshift(member);
  save();
  e.target.reset();
  update();

  alert("Member registered successfully!");
}

$("memberForm").addEventListener("submit", registerMember);

function renderMembers() {
  const query = $("memberSearch").value.toLowerCase();

  const filtered = members.filter(m =>
    m.name.toLowerCase().includes(query) ||
    m.phone.includes(query)
  );

  $("memberTable").innerHTML = filtered.map(m => `
    <tr>
      <td><b>${safe(m.name)}</b></td>
      <td>${safe(m.phone)}</td>
      <td>${safe(m.plan)}</td>
      <td>${safe(m.expiry)}</td>
      <td><span class="status ${getStatus(m).toLowerCase()}">
        ${getStatus(m)}
      </span></td>
      <td>
        <button class="outline" onclick="renewMember(${m.id})">Renew</button>
        <button class="outline" onclick="deleteMember(${m.id})">Delete</button>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="6">No members found.</td></tr>`;
}

function renewMember(id) {
  const m = members.find(x => x.id === id);
  if (!m) return;

  const price = m.price;
  const start = m.expiry >= new Date().toISOString().slice(0,10)
    ? m.expiry : new Date().toISOString().slice(0,10);

  m.expiry = addDays(start, plans[price].days);

  payments.unshift({
    id: Date.now(),
    memberId: id,
    amount: price,
    method: "Renewal",
    date: today()
  });

  save();
  update();
  alert("Membership renewed and payment recorded!");
}

function deleteMember(id) {
  if (!confirm("Are you sure you want to delete this member?")) return;

  members = members.filter(m => m.id !== id);
  save();
  update();
}

function markAttendance() {
  const id = Number($("attendanceMember").value);
  const m = members.find(x => x.id === id);

  if (!m) return alert("Select a member.");
  if (getStatus(m) === "Expired")
    return alert("Membership expired. Renew it first.");

  if (attendance.some(a => a.memberId === id && a.date === today()))
    return alert("Attendance already marked today.");

  attendance.unshift({
    memberId:id,
    date:today(),
    time:new Date().toLocaleTimeString()
  });

  save();
  update();
  alert("Attendance marked successfully!");
}

$("paymentForm").addEventListener("submit", function(e) {
  e.preventDefault();

  const id = Number($("paymentMember").value);
  const amount = Number($("paymentAmount").value);

  if (!members.some(m => m.id === id) || amount <= 0)
    return alert("Enter valid payment details.");

  payments.unshift({
    id:Date.now(),
    memberId:id,
    amount,
    method:$("paymentMethod").value,
    date:today()
  });

  save();
  this.reset();
  update();
  alert("Payment recorded successfully!");
});

function choosePlan(price) {
  showPage("members");
  $("memberPlan").value = price;
  $("memberName").focus();
}

function renderTables() {
  $("recentMembers").innerHTML = members.slice(0,5).map(m => `
    <tr>
      <td>${safe(m.name)}</td>
      <td>${safe(m.phone)}</td>
      <td>${safe(m.plan)}</td>
      <td>${safe(m.expiry)}</td>
      <td><span class="status ${getStatus(m).toLowerCase()}">${getStatus(m)}</span></td>
    </tr>
  `).join("") || `<tr><td colspan="5">No registrations yet.</td></tr>`;

  $("attendanceTable").innerHTML = attendance.map(a => {
    const m = members.find(x => x.id === a.memberId);
    return `<tr>
      <td>${m ? safe(m.name) : "Deleted Member"}</td>
      <td>${safe(a.date)}</td>
      <td>${safe(a.time)}</td>
      <td><span class="status active">Present</span></td>
    </tr>`;
  }).join("") || `<tr><td colspan="4">No attendance records.</td></tr>`;

  $("paymentTable").innerHTML = payments.map(p => {
    const m = members.find(x => x.id === p.memberId);
    return `<tr>
      <td>${m ? safe(m.name) : "Deleted Member"}</td>
      <td>${money(p.amount)}</td>
      <td>${safe(p.method)}</td>
      <td>${safe(p.date)}</td>
    </tr>`;
  }).join("") || `<tr><td colspan="4">No payment records.</td></tr>`;
}

function update() {
  const active = members.filter(m => getStatus(m) === "Active");
  const expired = members.length - active.length;
  const revenue = payments.reduce((s,p) => s + Number(p.amount), 0);
  const present = attendance.filter(a => a.date === today()).length;

  $("totalMembers").innerText = members.length;
  $("activeMembers").innerText = active.length;
  $("revenue").innerText = money(revenue);
  $("todayAttendance").innerText = present;

  $("donutTotal").innerText = members.length;
  $("legendActive").innerText = active.length;
  $("legendExpired").innerText = expired;

  const percentage = members.length ? active.length / members.length * 360 : 0;
  $("donut").style.background =
    `conic-gradient(#27c98a 0deg ${percentage}deg, #343946 ${percentage}deg 360deg)`;

  $("attendanceMember").innerHTML =
    `<option value="">Select Member</option>` +
    active.map(m => `<option value="${m.id}">${safe(m.name)}</option>`).join("");

  $("paymentMember").innerHTML =
    `<option value="">Select Member</option>` +
    members.map(m => `<option value="${m.id}">${safe(m.name)}</option>`).join("");

  $("reportMembers").innerText = members.length;
  $("reportRevenue").innerText = money(revenue);
  $("reportAttendance").innerText = attendance.length;
  $("reportExpired").innerText = expired;

  renderMembers();
  renderTables();
  drawChart();
}

function drawChart() {
  const canvas = $("revenueChart");
  const ctx = canvas.getContext("2d");
  const rect = canvas.getBoundingClientRect();
  const width = rect.width;
  const height = 210;
  const ratio = window.devicePixelRatio || 1;

  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);
  ctx.clearRect(0,0,width,height);

  const values = Array(12).fill(0);
  const currentYear = new Date().getFullYear();

  payments.forEach(p => {
    const d = new Date(p.date);
    if (!isNaN(d) && d.getFullYear() === currentYear)
      values[d.getMonth()] += Number(p.amount);
  });

  const max = Math.max(...values, 1000);
  const labels = ["Jan","Feb","Mar","Apr","May","Jun",
                  "Jul","Aug","Sep","Oct","Nov","Dec"];

  const left = 40, right = 12, top = 15, bottom = 30;
  const chartH = height - top - bottom;
  const chartW = width - left - right;

  ctx.font = "10px Inter";
  ctx.fillStyle = "#8992a2";
  ctx.strokeStyle = "#2b313d";
  ctx.lineWidth = 1;

  for (let i=0;i<5;i++) {
    const y = top + chartH * i / 4;
    ctx.beginPath();
    ctx.moveTo(left,y);
    ctx.lineTo(width-right,y);
    ctx.stroke();

    ctx.fillText(
      money(Math.round(max*(4-i)/4)),
      2,y+4
    );
  }

  const step = chartW / 12;
  values.forEach((v,i) => {
    const barH = v / max * chartH;
    const x = left + i*step + step*.2;
    const y = top + chartH - barH;

    ctx.fillStyle = i === new Date().getMonth()
      ? "#ff702e" : "#77452d";

    ctx.beginPath();
    ctx.roundRect(x,y,step*.6,Math.max(barH,2),4);
    ctx.fill();

    ctx.fillStyle = "#8992a2";
    ctx.textAlign = "center";
    ctx.fillText(labels[i],x+step*.3,height-9);
  });

  ctx.textAlign = "left";
}

function exportMembers() {
  const rows = [
    ["Name","Phone","Email","Plan","Price","Expiry","Status"],
    ...members.map(m => [
      m.name,m.phone,m.email,m.plan,m.price,m.expiry,getStatus(m)
    ])
  ];

  const csv = rows.map(row =>
    row.map(value => `"${String(value ?? "").replace(/"/g,'""')}"`).join(",")
  ).join("\n");

  const blob = new Blob(["\uFEFF"+csv], {type:"text/csv"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "FitZone-Member-Report.csv";
  a.click();
  URL.revokeObjectURL(url);
}

window.addEventListener("resize", drawChart);

update();
