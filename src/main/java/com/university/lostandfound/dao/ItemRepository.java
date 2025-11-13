package com.university.lostandfound.dao;

import com.university.lostandfound.model.Item;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import javax.sql.DataSource;
import java.sql.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Repository
public class ItemRepository {

    @Autowired
    private DataSource dataSource;

    private Item map(ResultSet rs) throws SQLException {
        Item i = new Item();
        i.setId(rs.getLong("id"));
        i.setItemName(rs.getString("item_name"));
        i.setCategory(rs.getString("category"));
        i.setDescription(rs.getString("description"));
        i.setLocation(rs.getString("location"));
        Date d = rs.getDate("date_reported");
        i.setDateReported(d != null ? d.toLocalDate() : null);
        i.setItemStatus(rs.getString("item_status"));
        i.setItemType(rs.getString("item_type"));
        i.setImagePath(rs.getString("image_path"));
        i.setReporterContact(rs.getString("reporter_contact"));
        i.setReportedByUserId((Long) rs.getObject("reported_by_user_id"));
        return i;
    }

    public List<Item> findAll() {
        List<Item> list = new ArrayList<>();
        String sql = "SELECT * FROM items ORDER BY date_reported DESC";
        try (Connection c = dataSource.getConnection();
             Statement s = c.createStatement();
             ResultSet rs = s.executeQuery(sql)) {
            while (rs.next()) list.add(map(rs));
        } catch (SQLException e) { e.printStackTrace(); }
        return list;
    }

    public List<Item> findByStatus(String status) {
        List<Item> list = new ArrayList<>();
        String sql = "SELECT * FROM items WHERE item_status = ? ORDER BY date_reported DESC";
        try (Connection c = dataSource.getConnection();
             PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, status);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) list.add(map(rs));
            }
        } catch (SQLException e) { e.printStackTrace(); }
        return list;
    }

    public Item findById(long id) {
        String sql = "SELECT * FROM items WHERE id=?";
        try (Connection c = dataSource.getConnection();
             PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setLong(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) return map(rs);
            }
        } catch (SQLException e) { e.printStackTrace(); }
        return null;
    }

    /** INSERT and return generated id */
 // src/main/java/com/university/lostandfound/dao/ItemRepository.java
    public Long saveAndReturnId(Item item) {
        String sql = "INSERT INTO items (item_name, category, description, location, date_reported, " +
                     "item_status, item_type, image_path, reporter_contact, reported_by_user_id) " +
                     "VALUES (?,?,?,?,?,?,?,?,?,?)";
        try (Connection c = dataSource.getConnection();
             PreparedStatement ps = c.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {

            ps.setString(1, item.getItemName());
            ps.setString(2, item.getCategory());
            ps.setString(3, item.getDescription());
            ps.setString(4, item.getLocation());
            ps.setDate(5, Date.valueOf(item.getDateReported() != null ? item.getDateReported() : LocalDate.now()));
            ps.setString(6, item.getItemStatus());
            ps.setString(7, item.getItemType());
            ps.setString(8, item.getImagePath());
            ps.setString(9, item.getReporterContact());
            if (item.getReportedByUserId() != null) ps.setLong(10, item.getReportedByUserId());
            else ps.setNull(10, Types.BIGINT);

            int rows = ps.executeUpdate();
            if (rows == 0) return null;

            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    long id = keys.getLong(1);
                    item.setId(id);
                    return id;                     // <— return the id
                }
            }
            return null;
        } catch (SQLException e) {
            e.printStackTrace();
            return null;
        }
    }

    /** partial update used by the edit modal */
    public boolean update(Item item) {
        String sql = "UPDATE items SET item_name=?, category=?, description=?, location=?, item_status=? WHERE id=?";
        try (Connection c = dataSource.getConnection();
             PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, item.getItemName());
            ps.setString(2, item.getCategory());
            ps.setString(3, item.getDescription());
            ps.setString(4, item.getLocation());
            ps.setString(5, item.getItemStatus());
            ps.setLong(6, item.getId());
            return ps.executeUpdate() > 0;
        } catch (SQLException e) { e.printStackTrace(); return false; }
    }

    public boolean updateImagePath(Long id, String imagePath) {
        String sql = "UPDATE items SET image_path=? WHERE id=?";
        try (Connection c = dataSource.getConnection();
             PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, imagePath);
            ps.setLong(2, id);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) { e.printStackTrace(); return false; }
    }


    public boolean deleteById(long id) {
        String sql = "DELETE FROM items WHERE id=?";
        try (Connection c = dataSource.getConnection();
             PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setLong(1, id);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) { e.printStackTrace(); return false; }
    }
}
