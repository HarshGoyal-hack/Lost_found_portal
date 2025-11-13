package com.university.lostandfound.model;

import java.time.LocalDate;

public class Item {
    private Long id;
    private String itemName;
    private String category;
    private String description;
    private String location;
    private LocalDate dateReported;
    private String itemStatus; 
    private String itemType;   
    private String imagePath;
    private String reporterContact;
    private Long reportedByUserId;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getItemName() { return itemName; }
    public void setItemName(String itemName) { this.itemName = itemName; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public LocalDate getDateReported() { return dateReported; }
    public void setDateReported(LocalDate dateReported) { this.dateReported = dateReported; }

    public String getItemStatus() { return itemStatus; }
    public void setItemStatus(String itemStatus) { this.itemStatus = itemStatus; }

    public String getItemType() { return itemType; }
    public void setItemType(String itemType) { this.itemType = itemType; }

    public String getImagePath() { return imagePath; }
    public void setImagePath(String imagePath) { this.imagePath = imagePath; }

    public String getReporterContact() { return reporterContact; }
    public void setReporterContact(String reporterContact) { this.reporterContact = reporterContact; }

    public Long getReportedByUserId() { return reportedByUserId; }
    public void setReportedByUserId(Long reportedByUserId) { this.reportedByUserId = reportedByUserId; }

    // ---- Compatibility aliases ----
    public Long getUserId() { return reportedByUserId; }
    public void setUserId(Long id) { this.reportedByUserId = id; }

    public String getStatus() { return itemStatus; }
    public void setStatus(String s) { this.itemStatus = s; }
}
