package com.university.lostandfound.controller;

import com.university.lostandfound.dao.ItemRepository;
import com.university.lostandfound.model.Item;
import com.university.lostandfound.service.FileStorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/items")
public class ItemController {

    @Autowired private ItemRepository repo;
    @Autowired private FileStorageService fileService;

    @GetMapping
    public List<Item> all() { return repo.findAll(); }

    @GetMapping("/lost")
    public List<Item> lost() { return repo.findByStatus("Lost"); }

    @GetMapping("/found")
    public List<Item> found() { return repo.findByStatus("Found"); }

    @GetMapping("/claimed")
    public List<Item> claimed() { return repo.findByStatus("Claimed"); }

    @GetMapping("/{id}")
    public ResponseEntity<?> one(@PathVariable long id) {
        Item i = repo.findById(id);
        return (i != null) ? ResponseEntity.ok(i) : ResponseEntity.notFound().build();
    }

    /** CREATE and return the generated id so the frontend can upload an image next */
    @PostMapping
    public ResponseEntity<?> create(@RequestBody Item item) {
        if (item.getDateReported() == null) item.setDateReported(LocalDate.now());
        Long id = repo.saveAndReturnId(item);     // <— IMPORTANT: returns generated id
        return (id != null)
                ? ResponseEntity.ok(Map.of("status","OK","id", id))
                : ResponseEntity.internalServerError().body("Insert failed");
    }


    /** EDIT modal saves partial fields */
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable long id, @RequestBody Item item) {
        item.setId(id);
        boolean ok = repo.update(item);
        return ok ? ResponseEntity.ok(Map.of("status","UPDATED"))
                  : ResponseEntity.internalServerError().body("Update failed");
    }

    /** Mark as claimed (admin action) */
    @PutMapping("/{id}/claim")
    public ResponseEntity<?> claim(@PathVariable long id) {
        Item item = repo.findById(id);
        if (item == null) return ResponseEntity.notFound().build();
        item.setItemStatus("Claimed");
        boolean ok = repo.update(item);
        return ok ? ResponseEntity.ok(Map.of("status","CLAIMED"))
                  : ResponseEntity.internalServerError().body("Claim failed");
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable long id) {
        boolean ok = repo.deleteById(id);
        return ok ? ResponseEntity.ok(Map.of("status","DELETED"))
                  : ResponseEntity.internalServerError().body("Delete failed");
    }

    /** IMAGE UPLOAD */
    @PostMapping("/{id}/image")
    public ResponseEntity<?> uploadImage(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        String filename = fileService.store(file);
        boolean ok = repo.updateImagePath(id, filename);
        return ok ? ResponseEntity.ok(Map.of("status","OK","image", filename))
                  : ResponseEntity.internalServerError().body("Image path update failed");
    }

    /** IMAGE SERVE */
    @GetMapping("/images/{filename}")
    public ResponseEntity<Resource> getImage(@PathVariable String filename) throws Exception {
        Path file = fileService.load(filename);
        Resource resource = new UrlResource(file.toUri());
        if (!resource.exists()) return ResponseEntity.notFound().build();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                .body(resource);
    }
}
