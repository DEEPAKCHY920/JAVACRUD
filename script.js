// Select DOM elements
const regform = document.querySelector(".register-form");
const profileInput = document.getElementById("profile");
const submitBtn = document.getElementById("submitBtn");
const updateBtn = document.getElementById("updateBtn");
const deleteAllBtn = document.getElementById("deleteAllBtn");
const searchInput = document.getElementById("search");
const modalElement = document.getElementById("newuser");
const closeModalBtn = document.getElementById("closeModalBtn");

// Custom modal controller (replaces Bootstrap Modal)
const userModal = {
    show: () => {
        modalElement.classList.add("show");
        document.body.style.overflow = "hidden";
    },
    hide: () => {
        modalElement.classList.remove("show");
        document.body.style.overflow = "";
    }
};

closeModalBtn.onclick = () => userModal.hide();

modalElement.onclick = (e) => {
    if (e.target === modalElement) {
        userModal.hide();
    }
};

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalElement.classList.contains("show")) {
        userModal.hide();
    }
});

// Load database from local storage
let allregdata = [];
if (localStorage.getItem("allregdata") !== null) {
    allregdata = JSON.parse(localStorage.getItem("allregdata"));
}

let editIndex = null;

// Helper function to read uploaded profile picture as Base64 string
const getProfilePic = () => {
    return new Promise((resolve) => {
        const file = profileInput.files[0];
        if (!file) {
            resolve(null);
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            resolve(e.target.result);
        };
        reader.readAsDataURL(file);
    });
};

// Function to render table rows dynamically
const renderTable = (data = allregdata) => {
    const tableBody = document.getElementById("tableData");
    tableBody.innerHTML = "";
    
    if (data.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">No users found. Click "Add New User" to add someone!</td>
            </tr>
        `;
        return;
    }

    data.forEach((user, index) => {
        // Find the actual index of this user in the source database array (for editing/deleting when filtered)
        const originalIndex = allregdata.indexOf(user);
        
        tableBody.innerHTML += `
            <tr class="animate__animated animate__fadeIn">
                <td>${index + 1}</td>
                <td>
                    <img src="${user.profile || 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQHEb6S6S8CQBycuoYsIzFukvQHP77e8dDxPHHtxL8Ccw&s=10'}" 
                         alt="${user.name}" 
                         width="40" 
                         height="40" 
                         class="user-avatar">
                </td>
                <td class="user-name">${user.name}</td>
                <td>${user.email}</td>
                <td>${user.phone}</td>
                <td>${user.dob}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-warning btn-icon edit-btn" type="button" onclick="editUser(${originalIndex})">
                            <i class="fa fa-edit"></i>
                        </button>
                        <button class="btn btn-danger btn-icon delete-btn" type="button" onclick="deleteUser(${originalIndex})">
                            <i class="fa fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
};

// Handle Form Submission (Add or Update)
regform.onsubmit = async (e) => {
    e.preventDefault();
    
    const nameVal = document.getElementById("name").value.trim();
    const emailVal = document.getElementById("email").value.trim();
    const phoneVal = document.getElementById("phone").value.trim();
    const dobVal = document.getElementById("dob").value;
    
    // Check if email already exists (excluding current user if editing)
    const isDuplicate = allregdata.some((user, index) => {
        if (editIndex !== null && index === editIndex) return false;
        return user.email.toLowerCase() === emailVal.toLowerCase();
    });

    if (isDuplicate) {
        swal("Error", "This email address is already registered!", "error");
        return;
    }

    let profilePic = await getProfilePic();
    
    if (editIndex === null) {
        // ADD NEW USER
        allregdata.push({
            name: nameVal,
            email: emailVal,
            phone: phoneVal,
            dob: dobVal,
            profile: profilePic
        });
        
        swal("Success", "User added successfully!", "success");
    } else {
        // UPDATE EXISTING USER
        const existingUser = allregdata[editIndex];
        allregdata[editIndex] = {
            name: nameVal,
            email: emailVal,
            phone: phoneVal,
            dob: dobVal,
            profile: profilePic || existingUser.profile // keep old profile pic if no new one is uploaded
        };
        
        swal("Success", "User updated successfully!", "success");
        editIndex = null;
    }
    
    // Save to LocalStorage
    localStorage.setItem("allregdata", JSON.stringify(allregdata));
    
    // Re-render, reset form state, hide modal
    renderTable();
    regform.reset();
    userModal.hide();
};

// Trigger form submit validation when Update button is clicked
updateBtn.onclick = () => {
    regform.requestSubmit();
};

// Open modal in "Add User" state
const openAddModal = () => {
    editIndex = null;
    regform.reset();
    document.querySelector(".modal-header h2").innerText = "Add New User";
    submitBtn.style.display = "inline-flex";
    updateBtn.style.display = "none";
    updateBtn.setAttribute("disabled", "true");
    userModal.show();
};
document.getElementById("addUserBtn").onclick = openAddModal;

// Open modal in "Edit User" state
const editUser = (index) => {
    editIndex = index;
    const user = allregdata[index];
    
    // Populate form fields
    document.getElementById("name").value = user.name;
    document.getElementById("email").value = user.email;
    document.getElementById("phone").value = user.phone;
    document.getElementById("dob").value = user.dob;
    
    // Reset file input (cannot prepopulate file inputs due to security restrictions)
    profileInput.value = "";
    
    // Change modal title and toggle buttons
    document.querySelector(".modal-header h2").innerText = "Update User Details";
    submitBtn.style.display = "none";
    updateBtn.style.display = "inline-flex";
    updateBtn.removeAttribute("disabled");
    
    // Show modal
    userModal.show();
};
window.editUser = editUser;

// Delete single user record
const deleteUser = (index) => {
    swal({
        title: "Are you sure?",
        text: "Once deleted, you will not be able to recover this user record!",
        icon: "warning",
        buttons: true,
        dangerMode: true,
    })
    .then((willDelete) => {
        if (willDelete) {
            allregdata.splice(index, 1);
            localStorage.setItem("allregdata", JSON.stringify(allregdata));
            renderTable();
            swal("User has been deleted!", {
                icon: "success",
            });
        }
    });
};
window.deleteUser = deleteUser;

// Delete all user records
deleteAllBtn.onclick = () => {
    if (allregdata.length === 0) {
        swal("Info", "There is no data to delete!", "info");
        return;
    }

    swal({
        title: "Delete All Users?",
        text: "This will permanently delete all records from the dashboard!",
        icon: "warning",
        buttons: true,
        dangerMode: true,
    })
    .then((willDelete) => {
        if (willDelete) {
            allregdata = [];
            localStorage.setItem("allregdata", JSON.stringify(allregdata));
            renderTable();
            swal("All user records have been cleared!", {
                icon: "success",
            });
        }
    });
};

// Real-time search/filter functionality
searchInput.oninput = (e) => {
    const val = e.target.value.toLowerCase().trim();
    const filteredData = allregdata.filter(user => {
        return user.name.toLowerCase().includes(val) || 
               user.email.toLowerCase().includes(val) || 
               user.phone.toString().includes(val) || 
               user.dob.includes(val);
    });
    renderTable(filteredData);
};

// Initialize table on load
document.addEventListener("DOMContentLoaded", () => {
    renderTable();
    updateBtn.style.display = "none";
});
